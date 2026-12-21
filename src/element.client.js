// element.client.js — cliente declarativo del motor element (ddm-element, ESPEC §14.2). Sin código por vista.
// Lo sirve el enlace CRUD-L con  <script src="/!/<paquete>/<entidad>/?_view=client.js">,  que agrega al final
// ElementClient.register(<descripción del elemento>). Lee atributos data-el-* del formulario:
//   form[data-el-element="venta"]   formulario del documento (los controles se mapean por su name con puntos)
//   [data-el-id="5"]                (en el form) sys_pk del documento; vacío = documento nuevo
//   [data-el-collection="renglones"] contenedor de filas;  [data-el-row="<clave>"] una fila
//   [data-el-field="total"]         muestra un campo (compute/virtual) o, con data-el-value, aporta su valor
//   [data-el-format="#,0.00"]       formato de lo mostrado (por omisión: el scale del campo)
//   [data-el-op="emitir"]           botón o form de una operación: se deshabilita según su when y pide su confirm
//   [data-el-endpoint]              (en el form) URL base del elemento; por omisión, la de este script
//   edit-table[name=<colección>]    (0.3) se le encienden row-buttons, el Lookup de cada referencia (data-source,
//                                   data-text, columns, empty-search) y show-option-text en Select, si la vista no los declaró;
//                                   (0.4) y tab-exit (salir con Tab en los bordes y con Esc; edit-table beta.9)
// (0.5) Antes de enviar un formulario confirma la celda que se está editando en sus edit-table (no se pierde al Guardar)
// (0.6, dkl-ddm 1.4) expresiones con null, isnull(), concat(), upper(), lower(), trim(), padleft(), padright() y agregados
// con expresión y condición; guardas protected … on/when y operation { only }; input[type=file] de un attachment toma su
// accept y su tamaño máximo. user(), var(), addDays(), input. y previous. los calcula solo el servidor
//   form[data-el-filter]            (0.3, listas) los filtros se aplican al cambiar, como en V12; vuelve a la página 1
//   th[data-el-sort="campo"]        (0.3, listas) ordena por ese campo (order=campo / campo:desc) y lo marca
// Recalcula compute/virtual en vivo, aplica default al elegir una referencia (consulta ?_view=buscar-<elemento>),
// habilita o deshabilita según las compuertas when y pide la confirmación declarada (confirm) de cada operación.
(function (global) {
  'use strict';
  if (global.ElementClient) return;

  // ------------------------------------------------------------------ mini lenguaje (ESPEC §4.4)
  function tokens(src) {
    const out = []; let i = 0; const s = String(src);
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
        let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++;
        out.push({ t: 'num', v: Number(s.slice(i, j)) }); i = j; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i; while (j < s.length && /[A-Za-z0-9_.]/.test(s[j])) j++;
        out.push({ t: 'id', v: s.slice(i, j) }); i = j; continue;
      }
      if (c === "'") {
        let j = i + 1; while (j < s.length && s[j] !== "'") j++;
        out.push({ t: 'str', v: s.slice(i + 1, j) }); i = j + 1; continue;
      }
      const two = s.substr(i, 2);
      if (['<=', '>=', '<>', '!=', '=='].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/%<>=(),'.includes(c)) { out.push({ t: c === '(' || c === ')' || c === ',' ? c : 'op', v: c }); i++; continue; }
      throw new Error('carácter inesperado: ' + c);
    }
    return out;
  }

  const PREC = { or: 1, and: 2, '=': 3, '==': 3, '!=': 3, '<>': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '+': 4, '-': 4, '*': 5, '/': 5, '%': 5 };
  function parse(src) {
    const tk = tokens(src); let p = 0;
    const peek = () => tk[p];
    const binop = (t) => t && (t.t === 'op' || (t.t === 'id' && /^(and|or)$/i.test(t.v))) ? (t.t === 'id' ? t.v.toLowerCase() : t.v) : null;
    function primary() {
      const t = tk[p++];
      if (!t) throw new Error('expresión incompleta');
      if (t.t === 'num') return { k: 'num', v: t.v };
      if (t.t === 'str') return { k: 'str', v: t.v };
      if (t.t === '(') { const e = expr(0); if (!tk[p] || tk[p++].t !== ')') throw new Error('falta )'); return e; }
      if (t.t === 'op' && t.v === '-') return { k: 'neg', a: primary() };
      if (t.t === 'id') {
        if (/^not$/i.test(t.v) && !(peek() && peek().t === '(')) return { k: 'not', a: primary() };
        if (peek() && peek().t === '(') {
          p++; const args = [];
          if (peek() && peek().t !== ')') { args.push(expr(0)); while (peek() && peek().t === ',') { p++; args.push(expr(0)); } }
          if (!tk[p] || tk[p++].t !== ')') throw new Error('falta )');
          return { k: 'call', f: t.v.toLowerCase(), args };
        }
        if (/^null$/i.test(t.v)) return { k: 'null' };
        return { k: 'id', v: t.v };
      }
      throw new Error('símbolo inesperado: ' + t.v);
    }
    function expr(min) {
      let left = primary();
      for (;;) {
        const op = binop(peek());
        if (!op || PREC[op] === undefined || PREC[op] <= min) break;
        p++; left = { k: 'bin', op, a: left, b: expr(PREC[op]) };
      }
      return left;
    }
    const e = expr(0);
    if (p < tk.length) throw new Error('sobra: ' + tk[p].v);
    return e;
  }

  const num = (v) => (v === null || v === undefined || v === '') ? 0 : (typeof v === 'boolean' ? (v ? 1 : 0) : (isNaN(Number(v)) ? v : Number(v)));
  const fix = (x) => Math.round(x * 1e10) / 1e10;
  const round = (x, d) => { const f = Math.pow(10, d || 0); const y = fix(x * f); return x < 0 ? -Math.trunc(-y + 0.5) / f : Math.trunc(y + 0.5) / f; };
  const get = (o, path) => path.split('.').reduce((a, k) => (a === null || a === undefined) ? undefined : a[k], o);
  function agg(fn, rows, field) {
    rows = Array.isArray(rows) ? rows : [];
    if (fn === 'count') return rows.length;
    let acc = 0;
    rows.forEach((r, i) => {
      const x = num(r ? get(r, field) : 0);
      if (i === 0 && (fn === 'min' || fn === 'max')) acc = x;
      if (fn === 'sum' || fn === 'avg') acc = fix(acc + x);
      if (fn === 'min' && x < acc) acc = x;
      if (fn === 'max' && x > acc) acc = x;
    });
    return (fn === 'avg' && rows.length) ? acc / rows.length : acc;
  }
  // 0.6: valores vacíos (null, sin valor o texto vacío de un control) y texto de un valor, como en el servidor
  const vacio = (v) => v === null || v === undefined || v === '';
  const NUMERICOS = ['int', 'long', 'decimal', 'double', 'float', 'bool', 'numeric', 'smallint', 'bigint'];
  const texto = (v) => vacio(v) ? '' : (typeof v === 'boolean' ? (v ? '1' : '0') : (typeof v === 'number' ? String(fix(v)) : String(v)));
  // Valor de un nodo sin convertir a número: un campo de texto conserva su texto ('007' no es 7)
  function crudo(n, r, st) {
    if (n.k === 'null') return null;
    if (n.k === 'id') {
      const v = get(r, n.v); const f = st && st.fields && st.fields[n.v];
      return vacio(v) ? null : (f && NUMERICOS.includes(f.type) ? num(v) : v);
    }
    return ev(n, r, st);
  }
  function rellena(n, r, st, izq) {
    const t = texto(crudo(n.args[0], r, st)); const w = num(ev(n.args[1], r, st)); const c = n.args[2] ? texto(crudo(n.args[2], r, st)) : ' ';
    return izq ? t.padStart(w, c) : t.padEnd(w, c);
  }
  function ev(n, r, st) {
    switch (n.k) {
      case 'num': case 'str': return n.v;
      case 'null': return null;
      case 'id': return num(get(r, n.v));
      case 'neg': return -num(ev(n.a, r, st));
      case 'not': return ev(n.a, r, st) ? 0 : 1;
      case 'bin': {
        if (['=', '==', '!=', '<>'].includes(n.op) && (n.a.k === 'null' || n.b.k === 'null')) {
          const nulo = vacio(crudo(n.a.k === 'null' ? n.b : n.a, r, st));
          return (nulo === (n.op === '=' || n.op === '==')) ? 1 : 0;
        }
        const a = ev(n.a, r, st), b = ev(n.b, r, st);
        switch (n.op) {
          case '+': return fix(num(a) + num(b));
          case '-': return fix(num(a) - num(b));
          case '*': return fix(num(a) * num(b));
          case '/': return num(b) === 0 ? 0 : num(a) / num(b);
          case '%': return num(a) % num(b);
          case '=': case '==': return a == b ? 1 : 0; // eslint-disable-line eqeqeq
          case '!=': case '<>': return a != b ? 1 : 0; // eslint-disable-line eqeqeq
          case '<': return a < b ? 1 : 0;
          case '<=': return a <= b ? 1 : 0;
          case '>': return a > b ? 1 : 0;
          case '>=': return a >= b ? 1 : 0;
          case 'and': return (a && b) ? 1 : 0;
          case 'or': return (a || b) ? 1 : 0;
        }
        break;
      }
      case 'call': {
        const f = n.f, A = n.args;
        if (['sum', 'count', 'min', 'max', 'avg'].includes(f)) {
          const path = A[0] && A[0].k === 'id' ? A[0].v : '';
          const dot = path.indexOf('.');
          const col = dot < 0 ? path : path.slice(0, dot);
          if (A.length === 1) return agg(f, get(r, col), dot < 0 ? '' : path.slice(dot + 1));
          // sum(col, expresión[, condición]) y count(col, condición): sobre cada renglón
          const sub = st && st.collections && st.collections[col];
          const cond = f === 'count' ? A[1] : A[2];
          const filas = (Array.isArray(get(r, col)) ? get(r, col) : []).filter((x) => !cond || ev(cond, x, sub));
          if (f === 'count') return filas.length;
          const vals = filas.map((x) => ({ v: crudo(A[1], x, sub) })).filter((x) => !(vacio(x.v) && f !== 'sum'));
          return agg(f, vals, 'v');
        }
        if (f === 'round') return round(num(ev(A[0], r, st)), A[1] ? num(ev(A[1], r, st)) : 0);
        if (f === 'abs') return Math.abs(num(ev(A[0], r, st)));
        if (f === 'if') return ev(A[0], r, st) ? crudo(A[1], r, st) : crudo(A[2], r, st);
        if (f === 'ifnull') { const v = crudo(A[0], r, st); return vacio(v) ? crudo(A[1], r, st) : num(v); }
        if (f === 'not') return ev(A[0], r, st) ? 0 : 1;
        if (f === 'isnull') return vacio(crudo(A[0], r, st)) ? 1 : 0;
        if (f === 'concat') return A.map((x) => texto(crudo(x, r, st))).join('');
        if (f === 'upper' || f === 'lower' || f === 'trim') {
          const v = crudo(A[0], r, st); if (vacio(v)) return null;
          return f === 'upper' ? texto(v).toUpperCase() : (f === 'lower' ? texto(v).toLowerCase() : texto(v).trim());
        }
        if (f === 'padleft') return rellena(n, r, st, true);
        if (f === 'padright') return rellena(n, r, st, false);
        throw new Error('función solo del servidor: ' + f); // next, now, today, hours, days, adddays, user, var
      }
    }
    throw new Error('expresión no válida');
  }
  function compile(src, st) {
    const SERVER = ['next', 'now', 'today', 'hours', 'days', 'adddays', 'user', 'var'];
    const onlyServer = (n) => !!n && ((n.k === 'call' && SERVER.includes(n.f)) || (n.k === 'id' && /^(input|previous)\./i.test(n.v)) || [n.a, n.b].concat(n.args || []).some(onlyServer));
    try { const tree = parse(src); return onlyServer(tree) ? null : (r) => ev(tree, r, st); } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ nombres con puntos ↔ documento
  const isRow = (t) => /^n?[0-9]+$/.test(t || '');
  function controls(form) {
    const own = form.id ? Array.from(document.querySelectorAll('[form="' + form.id + '"][name]')) : [];
    return Array.from(form.querySelectorAll('[name]')).concat(own).filter((c) => c.type !== 'file');
  }
  const nameOf = (c) => c.getAttribute('name') || '';
  function valueOf(c) {
    if (c.type === 'checkbox') return c.checked ? 1 : 0;
    const v = (c.value !== undefined) ? c.value : c.getAttribute('value');
    return v === null || v === undefined || v === 'undefined' ? '' : v;
  }
  function setPath(o, parts, v) {
    let x = o;
    for (let i = 0; i < parts.length - 1; i++) { if (typeof x[parts[i]] !== 'object' || x[parts[i]] === null) x[parts[i]] = {}; x = x[parts[i]]; }
    x[parts[parts.length - 1]] = v;
  }
  // Documento a partir del formulario (misma convención que el enlace CRUD-L: elem.crudl.desplegar)
  function readDoc(form, meta) {
    const doc = {}; const rows = {}; const order = {};
    // un mismo name puede venir dos veces (input-key y su input interno, que es el que se envía): gana el no vacío
    const vals = new Map();
    controls(form).forEach((c) => {
      const n = nameOf(c); if (!n) return;
      const v = valueOf(c);
      if (!vals.has(n) || String(v).trim() !== '') vals.set(n, v);
    });
    vals.forEach((v, n) => {
      const parts = n.split('.');
      if (parts.length >= 3 && isRow(parts[1]) && meta.collections && meta.collections[parts[0]]) {
        const col = parts[0], k = parts[1];
        rows[col] = rows[col] || {}; order[col] = order[col] || [];
        if (!rows[col][k]) { rows[col][k] = { __row: k }; order[col].push(k); }
        setPath(rows[col][k], parts.slice(2), v);
      } else setPath(doc, parts, v);
    });
    // valores de solo lectura (p. ej. el estado en una pastilla): en todo el documento, fuera de las filas
    document.querySelectorAll('[data-el-field][data-el-value]').forEach((e) => {
      if (e.closest('[data-el-row]')) return;
      setPath(doc, e.getAttribute('data-el-field').split('.'), e.getAttribute('data-el-value'));
    });
    // edit-table name="<colección>": sus filas (DataArray) son la colección; las claves con punto («producto.codigo»)
    // se despliegan como objetos. El cálculo es el compute del elemento (el cliente lo escribe en las filas: prepTable).
    Object.keys(meta.collections || {}).forEach((col) => {
      const et = form.querySelector('edit-table[name="' + col + '"]');
      if (!et || !Array.isArray(et.DataArray)) return;
      rows[col] = {}; order[col] = [];
      et.DataArray.forEach((src, i) => {
        const r = { __row: 'et' + i, __et: true };
        Object.entries(src || {}).forEach(([k, v]) => { if (v !== null && typeof v === 'object' && !Array.isArray(v)) r[k] = JSON.parse(JSON.stringify(v)); else setPath(r, k.split('.'), v); });
        rows[col][r.__row] = r; order[col].push(r.__row);
      });
    });
    // una colección sin controles ni edit-table en la vista no se conoce: la raíz no se recalcula (no se pintan ceros)
    const desconocidas = Object.keys(meta.collections || {}).filter((col) => !order[col]);
    if (desconocidas.length) Object.defineProperty(doc, '__partial', { value: desconocidas, enumerable: false });
    Object.keys(meta.collections || {}).forEach((col) => {
      doc[col] = (order[col] || []).map((k) => rows[col][k]).filter((r) => Object.keys(r).every((f) => {
        const v = r[f]; if (f === '__row' || f === '__et' || typeof v !== 'object' || v === null) return true;
        return Object.values(v).some((x) => String(x).trim() !== '');
      }));
    });
    return doc;
  }

  // ------------------------------------------------------------------ cálculo (mismo orden que el motor)
  function prepare(st) {
    // un resultado para un campo numérico se deja como número (un valor del formulario llega como texto)
    const tipo = (f, t, fn) => fn && (NUMERICOS.includes(t || (st.fields && st.fields[f] && st.fields[f].type)) ? (r) => num(fn(r)) : fn);
    st.__c = (st.computes || []).map(([f, x]) => [f, tipo(f, '', compile(x, st))]).filter((p) => p[1]);
    st.__v = (st.virtuals || []).map(([f, x, t]) => [f, tipo(f, t, compile(x, st))]).filter((p) => p[1]);
    Object.values(st.collections || {}).forEach(prepare);
    Object.values(st.parts || {}).forEach(prepare);
  }
  function calc(st, row) {
    if (!row) return;
    Object.entries(st.collections || {}).forEach(([k, sub]) => (row[k] || []).forEach((r) => calc(sub, r)));
    Object.entries(st.parts || {}).forEach(([k, sub]) => calc(sub, row[k]));
    // una colección que la vista no trae (__partial): los compute y virtual de este nivel se quedan con lo leído
    // (lo guardado, p. ej. data-el-value), no se recalculan con cero renglones (ESPEC §14.2)
    if (row.__partial) return;
    st.__c.forEach(([f, fn]) => { row[f] = fn(row); });
    st.__v.forEach(([f, fn]) => { row[f] = fn(row); });
  }

  function fmt(v, el, fdef) {
    const f = el.getAttribute('data-el-format');
    if (typeof v !== 'number') return v === null || v === undefined ? '' : String(v);
    let dec = fdef && fdef.type === 'decimal' ? 2 : (Number.isInteger(v) ? 0 : 2);
    if (f) { const m = f.split('.')[1]; dec = m ? m.length : 0; }
    const grp = f ? f.includes(',') : true;
    return v.toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: grp });
  }
  function show(el, v, fdef) {
    if (el.matches('input,select,textarea')) { if (el.value !== String(v)) el.value = (typeof v === 'number' && fdef && fdef.type === 'decimal') ? String(round(v, 2)) : String(v ?? ''); }
    else el.textContent = fmt(v, el, fdef);
  }

  // ------------------------------------------------------------------ enlace con un formulario
  function bind(form, meta, base) {
    if (form.__elBound) return; form.__elBound = true;
    const endpoint = form.getAttribute('data-el-endpoint') || base;
    const id = Number(form.getAttribute('data-el-id') || 0);

    function recalc() {
      const doc = readDoc(form, meta);
      calc(meta, doc);
      const all = Array.from(document.querySelectorAll('[data-el-field]'));
      Object.entries(meta.collections || {}).forEach(([col, sub]) => {
        (doc[col] || []).forEach((r) => {
          all.filter((e) => { const rw = e.closest('[data-el-row]'); return rw && rw.getAttribute('data-el-row') === r.__row && !e.hasAttribute('data-el-value'); })
            .forEach((e) => { const f = e.getAttribute('data-el-field'); if (f in r && (sub.fields[f] && sub.fields[f].computed || sub.__v.some((p) => p[0] === f))) show(e, r[f], sub.fields[f]); });
          sub.__c.forEach(([f]) => { const c = form.querySelector('[name="' + col + '.' + r.__row + '.' + f + '"]'); if (c) show(c, r[f], sub.fields[f]); });
        });
      });
      if (!doc.__partial) all.filter((e) => { const rw = e.closest('[data-el-row]'); return !(rw && form.contains(rw)) && !e.hasAttribute('data-el-value'); })
        .forEach((e) => { const f = e.getAttribute('data-el-field'); if (meta.__c.some((p) => p[0] === f) || meta.__v.some((p) => p[0] === f)) show(e, doc[f], meta.fields[f]); });
      if (!doc.__partial) meta.__c.forEach(([f]) => { const c = form.querySelector('[name="' + f + '"]'); if (c) show(c, doc[f], meta.fields[f]); });
      gates(doc);
      form.dispatchEvent(new CustomEvent('el-recalc', { detail: doc, bubbles: true }));
      return doc;
    }

    const enWhen = (w, doc) => { const v = get(doc, w.field); const x0 = (v !== null && typeof v === 'object') ? (v.sys_pk ?? Object.values(v)[0]) : v; return vacio(x0) ? !!w.nullok : w.in.some((x) => String(x) === String(x0)); };
    // 0.6: guardas protected … on "operaciones" when "campo" in (…). Un renglón nuevo cuenta como alta
    const guarded = (m, op, doc) => !!(m && m.guards && m.guards.some((g) => (!g.on || !g.on.length || g.on.includes(op)) && (!g.when || (op !== 'create' && enWhen(g.when, doc)))));
    function allowed(op, doc) {
      const o = meta.operations[op];
      if (!o) return false;
      if (!id && op !== 'create' && op !== 'calcular' && !(o.write === 0 && !o.standard)) return false;
      if (id && op === 'create') return false;
      if (!o.when) return true;
      return enWhen(o.when, doc);
    }
    function gates(doc) {
      document.querySelectorAll('[data-el-op]').forEach((e) => {
        const ok = allowed(e.getAttribute('data-el-op'), doc);
        const targets = e.tagName === 'FORM' ? Array.from(e.querySelectorAll('button,input[type=submit]')).concat(Array.from(document.querySelectorAll('[form="' + e.id + '"]'))) : [e];
        targets.forEach((t) => { if ('disabled' in t) t.disabled = !ok; t.toggleAttribute('data-el-disabled', !ok); });
      });
      // el formulario se edita solo si se puede guardar (create si es nuevo, update si existe)
      const opDoc = id ? 'update' : 'create';
      const edit = allowed(opDoc, doc);
      const only = meta.operations[opDoc] && meta.operations[opDoc].only;
      controls(form).forEach((c) => {
        if (c.type === 'hidden') return;
        const parts = nameOf(c).split('.');
        let st = meta, fname = parts[0], op1 = opDoc, reg = doc;
        if (parts.length >= 3 && isRow(parts[1]) && meta.collections[parts[0]]) { st = meta.collections[parts[0]]; fname = parts[2]; op1 = /^n/.test(parts[1]) ? 'create' : opDoc; reg = (doc[parts[0]] || []).find((x) => x.__row === parts[1]) || {}; }
        const fd = st.fields[fname], rd = st.refs && st.refs[fname];
        // el miembro de la raíz al que pertenece el control: campo, referencia, parte o colección
        const raiz = meta.fields[parts[0]] || (meta.refs && meta.refs[parts[0]]) || (meta.parts && meta.parts[parts[0]]) || (meta.collections && meta.collections[parts[0]]);
        const ro = !edit || (fd && fd.protected) || (rd && rd.protected) || (raiz && raiz.protected) || (only && raiz && !only.includes(parts[0]))
          || guarded(raiz, opDoc, doc) || (st !== meta && (guarded(fd, op1, reg) || guarded(rd, op1, reg)));
        if (c.tagName === 'EDIT-TABLE') {
          // edit-table (form-associated): disabled lo deja en ReadOnly (formDisabledCallback); no se envía, y no hace
          // falta, porque la operación no está permitida
          if (ro) { if (!c.hasAttribute('disabled')) { c.setAttribute('disabled', ''); c.__elDis = true; } } else if (c.__elDis) { c.removeAttribute('disabled'); c.__elDis = false; }
        } else if (c.tagName.includes('-')) {
          // input-key y demás componentes: disabled="true" (el componente lo atiende); su input oculto se sigue enviando
          if (ro) { if (c.getAttribute('disabled') !== 'true') { c.setAttribute('disabled', 'true'); c.__elDis = true; } } else if (c.__elDis) { c.removeAttribute('disabled'); c.__elDis = false; }
        } else if ('readOnly' in c && c.tagName !== 'SELECT') c.readOnly = ro; else if ('disabled' in c && c.tagName === 'SELECT') c.disabled = ro;
        c.toggleAttribute('data-el-readonly', !!ro);
      });
      form.querySelectorAll('button[type=submit]:not([data-el-op]),input[type=submit]:not([data-el-op])').forEach((b) => { b.disabled = !edit; });
      document.querySelectorAll('[form="' + form.id + '"][type=submit]:not([data-el-op])').forEach((b) => { if (form.id) b.disabled = !edit; });
    }

    // default: al elegir una referencia (nombre <ref>.<clave> o <col>.<fila>.<ref>.<clave>) toma sus valores
    async function applyDefaults(c) {
      const parts = nameOf(c).split('.');
      let st = meta, prefix = '', rest = parts;
      if (parts.length >= 4 && isRow(parts[1]) && meta.collections[parts[0]]) { st = meta.collections[parts[0]]; prefix = parts[0] + '.' + parts[1] + '.'; rest = parts.slice(2); }
      if (rest.length !== 2) return false;
      const [refName, key] = rest; const rd = st.refs && st.refs[refName];
      if (!rd || !rd.lookup) return false;
      const defs = Object.entries(st.defaults || {}).filter(([, d]) => d.ref === refName);
      if (!defs.length) return false;
      const v = String(valueOf(c)).trim(); if (!v) return false;
      const url = endpoint + (endpoint.includes('?') ? '&' : '?') + '_view=buscar-' + encodeURIComponent(rd.lookup) + '&f.' + encodeURIComponent(key) + '=' + encodeURIComponent(v) + '&size=1';
      let items = [];
      try { const r = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' }); items = await r.json(); } catch (e) { return false; }
      const it = Array.isArray(items) ? items.find((x) => String(x[key]).toLowerCase() === v.toLowerCase()) || items[0] : null;
      if (!it) return false;
      defs.forEach(([f, d]) => {
        const t = form.querySelector('[name="' + prefix + f + '"]');
        if (t && it[d.field] !== undefined && it[d.field] !== null) { t.value = it[d.field]; t.dispatchEvent(new Event('input', { bubbles: true })); }
      });
      return true;
    }

    // ---------------------------------------------------------------- filas de un edit-table[name=<colección>]
    // El cliente escribe en las filas (API pública: DataArray, UpdateDataMember, Columns, GetTrByIndex, SetTdValue) lo
    // que el elemento declara: al cambiar la clave de una referencia, sus campos (<ref>.<campo>) y los default que
    // dependen de ella; en cada cambio, los compute y virtual de la fila. La vista no repite formula ni data-fill.
    const tables = {};
    Object.keys(meta.collections || {}).forEach((col) => { const t = form.querySelector('edit-table[name="' + col + '"]'); if (t) tables[col] = t; });
    const computed = (sub, f) => !!((sub.fields[f] && sub.fields[f].computed) || sub.__c.some((p) => p[0] === f) || sub.__v.some((p) => p[0] === f));
    const leaves = (o, pre, out) => { Object.entries(o || {}).forEach(([k, v]) => { if (k.startsWith('__')) return; if (v !== null && typeof v === 'object' && !Array.isArray(v)) leaves(v, pre + k + '.', out); else out.push([pre + k, v]); }); return out; };
    const same = (a, b) => (typeof b === 'number' && String(a ?? '').trim() !== '' && !isNaN(Number(a))) ? Number(a) === b : String(a ?? '') === String(b ?? '');
    function paint(t, i, field) {
      const tr = t.GetTrByIndex(i); if (!tr) return;
      const tds = tr.querySelectorAll('td:not(.et-sel-col)');
      const sel = t.EdiTable && typeof t.EdiTable.GetSelector === 'function' ? t.EdiTable.GetSelector() : null;
      (t.Columns || []).forEach((cd, k) => {
        const td = tds[k];
        if (!cd || cd.field !== field || !td || cd.template || td.querySelector('input,select,textarea')) return;   // la celda en edición no se pisa
        const v = get(t.DataArray[i], field) ?? '';
        if (sel && td.contains(sel)) sel.textContent = String(v); else t.SetTdValue(td, v, true, cd);
      });
    }
    function put(t, i, field, v) {
      if (same(get(t.DataArray[i], field), v)) return false;
      t.UpdateDataMember(i, field, v, true);   // stopfire: sin FieldUpdated ni rowchange (no hay ciclo)
      paint(t, i, field);
      return true;
    }
    // compute y virtual de la fila; una fila sin nada capturado no se toca (si no, la fila vacía se enviaría con importe 0)
    function computeRow(t, sub, i) {
      const r = t.DataArray[i]; if (!r || typeof r !== 'object') return;
      if (!leaves(r, '', []).some(([k, v]) => !computed(sub, k) && String(v ?? '').trim() !== '')) return;
      const w = JSON.parse(JSON.stringify(r));
      sub.__c.concat(sub.__v).forEach(([f, fn]) => { let v; try { v = fn(w); } catch (e) { return; } w[f] = v; put(t, i, f, v); });
    }
    async function refRow(t, sub, row, refName, key, value) {
      const rd = sub.refs[refName]; if (!rd || !rd.lookup) return;
      const v = String(value ?? '').trim(); if (!v) return;
      const url = endpoint + (endpoint.includes('?') ? '&' : '?') + '_view=buscar-' + encodeURIComponent(rd.lookup) + '&f.' + encodeURIComponent(key) + '=' + encodeURIComponent(v) + '&size=1';
      let items = [];
      try { const r = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' }); items = await r.json(); } catch (e) { return; }
      const it = Array.isArray(items) ? items.find((x) => String(x[key]).toLowerCase() === v.toLowerCase()) : null;
      const i = t.DataArray.indexOf(row);   // la fila pudo moverse mientras llegaba la respuesta
      if (!it || i < 0 || String(get(row, refName + '.' + key) ?? '').trim().toLowerCase() !== v.toLowerCase()) return;
      (rd.fields || []).forEach((f) => { if (f !== key && it[f] !== undefined && it[f] !== null) put(t, i, refName + '.' + f, it[f]); });
      Object.entries(sub.defaults || {}).forEach(([f, d]) => { if (d.ref === refName && it[d.field] !== undefined && it[d.field] !== null) put(t, i, f, it[d.field]); });
      computeRow(t, sub, i);
      recalc();
    }
    function prepTable(col) {
      const t = tables[col], sub = meta.collections[col];
      if (t.__elPrep || !Array.isArray(t.Columns) || !t.Columns.length || !Array.isArray(t.DataArray)) return;
      t.__elPrep = true;
      // columnas de compute/virtual y de campos de una referencia (no su clave): de solo lectura, si la vista no dijo otra cosa
      t.Columns.forEach((cd) => {
        if (!cd || !cd.field || cd.readonly !== undefined) return;
        const p = String(cd.field).split('.');
        const rd = p.length === 2 && sub.refs[p[0]];
        if ((p.length === 1 && computed(sub, p[0])) || (rd && !(rd.keys || []).some((k) => [].concat(k).includes(p[1])))) cd.readonly = 'true';
      });
      // 0.3: lo que la vista no declaró sale del elemento (la vista lo puede apagar declarándolo):
      // - row-buttons: botones visibles «Agregar renglón» / «Quitar renglón» (estilo de los detalles de V12);
      // - Lookup de una referencia: data-source (buscar-<lookup> por clave o por el primer campo de texto), data-text,
      //   columns y empty-search (F4 sin texto muestra el catálogo);
      // - Select sin keyfield: la celda muestra el texto de options (show-option-text), no la llave.
      if (!t.hasAttribute('row-buttons') && 'RowButtons' in t) t.RowButtons = true;
      // - 0.4, tab-exit (edit-table beta.9): Tab en la última celda y Mayús+Tab en la primera salen de la rejilla, Esc
      //   suelta el foco al siguiente control y la tabla es parada de Tab. V12 no lo activa en sus rejillas (webshell
      //   1.3.5); las vistas de element sí. La vista lo apaga con tab-exit="false" en la tabla o
      //   data-et-tab-exit="false" en un contenedor.
      if (!t.hasAttribute('tab-exit') && !(t.parentElement && t.parentElement.closest('[data-et-tab-exit]')) && 'TabExit' in t) t.TabExit = true;
      let repintar = false;
      t.Columns.forEach((cd) => {
        if (!cd || !cd.field) return;
        const p = String(cd.field).split('.');
        const rd = p.length === 2 && sub.refs[p[0]];
        if (rd && rd.lookup && String(cd.lookup) === 'true' && typeof t.SetLookupDefaults === 'function') {
          const key = p[1];
          const propios = (rd.fields || []).filter((f) => !/^sys_/i.test(f));   // sys_pk, sys_guid: no son para buscar ni mostrar
          const txt = propios.find((f) => f !== key && !(rd.keys || []).some((k) => [].concat(k).includes(f)));
          const busca = txt ? key + '|' + txt : key;
          t.SetLookupDefaults(cd.field, {
            'data-source': endpoint + (endpoint.includes('?') ? '&' : '?') + '_view=buscar-' + encodeURIComponent(rd.lookup) + '&f.' + busca + '__like=@search',
            'data-text': txt || null,
            'columns': [key].concat(propios.filter((f) => f !== key)).join(','),
            'empty-search': 'true'
          });
        }
        if (String(cd.type || '').toLowerCase() === 'select' && cd.keyfield === undefined && cd['show-option-text'] === undefined) { cd['show-option-text'] = 'true'; repintar = true; }
      });
      if (repintar) t.DataArray.forEach((r, i) => t.UpdateRow(i));
      t.DataArray.forEach((r, i) => computeRow(t, sub, i));
      t.addEventListener('rowchange', (ev) => {
        const d = ev.detail || {}; const i = typeof d.index === 'number' ? d.index : t.DataArray.indexOf(d.row);
        if (i < 0 || !t.DataArray[i]) return;
        const p = String(d.field || '').split('.');
        if (p.length === 2 && sub.refs[p[0]] && sub.refs[p[0]].lookup) refRow(t, sub, t.DataArray[i], p[0], p[1], get(t.DataArray[i], d.field));
        computeRow(t, sub, i);
        recalc();
      });
      t.addEventListener('datachange', () => recalc());
    }
    const prepTables = () => Object.keys(tables).forEach(prepTable);

    let last = new WeakMap();
    const onChange = (ev) => {
      const c = ev.composedPath ? ev.composedPath().find((x) => x && x.getAttribute && x.getAttribute('name')) : ev.target;
      if (c && c.getAttribute && c.getAttribute('name') && (ev.type === 'change' || ev.type === 'el-pick')) {
        const v = String(valueOf(c));
        if (last.get(c) !== v) { last.set(c, v); applyDefaults(c).then((done) => { if (done) recalc(); }); }
      }
      recalc();
    };
    ['input', 'change', 'el-pick'].forEach((t) => form.addEventListener(t, onChange));
    // input-key (InputKey 2) avisa la elección con el evento Selected (composed): se atiende cuando ya puso su valor
    form.addEventListener('Selected', (ev) => setTimeout(() => onChange({ type: 'change', target: ev.target, composedPath: () => [ev.target] }), 0));
    // input-key (y otros componentes) avisan con eventos propios o solo cambian value: se vigila su valor
    const watch = () => {
      prepTables();   // el edit-table puede terminar de iniciarse después de este script
      controls(form).forEach((c) => { if (c.tagName.includes('-') && c.tagName !== 'EDIT-TABLE') { const v = String(valueOf(c)); if (c.__elv !== undefined && c.__elv !== v) onChange({ type: 'change', target: c }); c.__elv = v; } });
      form.querySelectorAll('edit-table').forEach((t) => { let v = ''; try { v = JSON.stringify(t.DataArray); } catch (e) { v = ''; } if (t.__elv !== undefined && t.__elv !== v) recalc(); t.__elv = v; });
    };
    setInterval(watch, 400); watch();

    // confirm declarado: en el envío del formulario de la operación o del propio documento
    const ask = (op) => { const o = meta.operations[op]; return !(o && o.confirm) || global.confirm(o.confirm); };
    document.addEventListener('submit', (ev) => {
      const f = ev.target; if (!(f instanceof HTMLFormElement)) return;
      const sub = ev.submitter;
      const op = (sub && sub.getAttribute('data-el-op')) || f.getAttribute('data-el-op') || (f === form ? (id ? 'update' : 'create') : null);
      if (!op || !(f === form || f.hasAttribute('data-el-op') || (sub && sub.hasAttribute('data-el-op')))) return;
      if (!allowed(op, readDoc(form, meta)) || !ask(op)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
    }, true);

    // 0.6: input[type=file] de un attachment: accept y tamaño máximo declarados (el servidor los vuelve a revisar)
    Object.entries(meta.attachments || {}).forEach(([f, a]) => {
      form.querySelectorAll('input[type=file][name="' + f + '"]').forEach((c) => {
        if (!c.hasAttribute('accept') && a.accept && a.accept.length) c.setAttribute('accept', a.accept.join(','));
        c.addEventListener('change', () => { const x = c.files && c.files[0]; c.setCustomValidity(x && a.max && x.size > a.max * 1048576 ? 'El archivo pesa más de ' + a.max + ' MB' : ''); if (x) c.reportValidity(); });
      });
    });

    form.__el = { recalc, meta, readDoc: () => readDoc(form, meta), allowed: (op) => allowed(op, readDoc(form, meta)) };
    recalc();
  }

  // ---------------------------------------------------------------- listas (0.3): filtros y orden sin JS de la vista
  // form[data-el-filter]: los filtros se aplican al cambiar (select, fecha, casilla, input-key), como la barra de filtros
  //   de las listas de V12 (onchange → submit); el texto se aplica con Enter. Vuelve a la página 1.
  // th[data-el-sort="campo"]: clic (o Enter/Espacio) ordena la lista por ese campo (order=campo, otra vez = campo:desc)
  //   y marca el encabezado (aria-sort, ▲/▼). Los formularios GET de la página (filtros, páginas) conservan el orden.
  function lists(doc) {
    const url = new URL(doc.location.href);
    const order = url.searchParams.get('order') || '';
    doc.querySelectorAll('form[data-el-filter]').forEach((f) => {
      if (f.__elFilter) return; f.__elFilter = true;
      const go = () => { const pg = f.querySelector('[name=page]'); if (pg) pg.value = '1'; if (typeof f.requestSubmit === 'function') f.requestSubmit(); else f.submit(); };
      const auto = (el) => el && el.tagName && (el.tagName === 'SELECT' || el.tagName.includes('-') || ['date', 'datetime-local', 'month', 'checkbox', 'radio'].includes(String(el.type || '').toLowerCase()));
      f.addEventListener('change', (ev) => { const el = ev.composedPath ? ev.composedPath()[0] : ev.target; const host = ev.target; if (auto(el) || auto(host)) go(); });
      f.addEventListener('Selected', () => setTimeout(go, 0));
    });
    doc.querySelectorAll('th[data-el-sort]').forEach((th) => {
      if (th.__elSort) return; th.__elSort = true;
      const campo = th.getAttribute('data-el-sort');
      const actual = order.replace(/:(asc|desc)$/, '') === campo ? (/:desc$/.test(order) ? 'descending' : 'ascending') : 'none';
      th.setAttribute('aria-sort', actual);
      th.setAttribute('tabindex', '0');
      th.style.cursor = 'pointer';
      th.title = th.title || 'Ordenar por esta columna';
      if (actual !== 'none') { const m = doc.createElement('span'); m.className = 'el-sort-mark'; m.setAttribute('aria-hidden', 'true'); m.textContent = actual === 'ascending' ? ' ▲' : ' ▼'; th.appendChild(m); }
      const ir = () => { const u = new URL(doc.location.href); u.searchParams.set('order', actual === 'ascending' ? campo + ':desc' : campo); u.searchParams.delete('page'); doc.location.href = u.toString(); };
      th.addEventListener('click', ir);
      th.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ir(); } });
    });
    if (order && !doc.__elOrder) {
      doc.__elOrder = true;
      doc.addEventListener('submit', (ev) => {
        const f = ev.target; if (!(f instanceof HTMLFormElement) || String(f.method).toLowerCase() !== 'get' || f.querySelector('[name=order]')) return;
        const h = doc.createElement('input'); h.type = 'hidden'; h.name = 'order'; h.value = order; f.appendChild(h);
      }, true);
    }
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => lists(document)); else lists(document);
  }

  // ---------------------------------------------------------------- 0.5: no perder la celda que se está editando
  // edit-table confirma lo tecleado en una celda solo con Enter/Tab o con su auto-confirm, que revisa cada segundo si el
  // foco salió de la tabla. Un clic en «Guardar» (o Ctrl+S) envía antes: la celda en edición y el renglón nuevo que
  // todavía no está en DataArray no viajaban, y se perdían sin aviso (Cuadrillas 2, nota de avance; tarea 20261219-1012).
  // Antes del envío se confirma la edición pendiente de cada edit-table del formulario (también las que están fuera y
  // lo nombran con form=). Si la celda no pasa su validación (ConfirmEdit = false), no se envía y el foco vuelve a ella.
  function pendingTables(f) {
    const out = [];
    const add = (t) => { if (t && !out.includes(t)) out.push(t); };
    f.querySelectorAll('edit-table').forEach(add);
    if (f.id) document.querySelectorAll('edit-table[form="' + f.id + '"]').forEach(add);
    return out.filter((t) => t.Editing && typeof t.ConfirmEdit === 'function' && typeof t.CurrentTd === 'function');
  }
  function confirmPending(f) {
    let ok = true;
    pendingTables(f).forEach((t) => {
      let r = true;
      try { r = t.ConfirmEdit(t.CurrentTd()); } catch (e) { r = true; }
      if (r === false) { ok = false; try { t.focus(); } catch (e) { /* sin foco */ } }
    });
    return ok;
  }
  if (typeof document !== 'undefined' && !document.__elPending) {
    document.__elPending = true;
    // submit (captura, antes que las demás escuchas del documento): con una celda inválida no se envía
    document.addEventListener('submit', (ev) => {
      const f = ev.target; if (!(f instanceof HTMLFormElement)) return;
      if (!confirmPending(f)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
    }, true);
    // formdata (form.submit() o new FormData(form) no pasan por submit): confirma antes de que edit-table arme sus filas
    document.addEventListener('formdata', (ev) => { const f = ev.target; if (f instanceof HTMLFormElement) confirmPending(f); }, true);
  }

  const registry = {};
  const scriptBase = (() => { if (typeof document === 'undefined') return ''; const s = document.currentScript; if (!s || !s.src) return location.pathname; const u = new URL(s.src, location.href); return u.pathname; })();
  function attach(name) {
    document.querySelectorAll('form[data-el-element]').forEach((f) => {
      const n = f.getAttribute('data-el-element');
      if (n.toLowerCase() === name.toLowerCase()) bind(f, registry[name].meta, registry[name].base);
    });
  }
  global.ElementClient = {
    version: '0.6',
    parse, compile, tokens, readDoc, calc,
    register(meta) {
      prepare(meta);
      if (typeof document === 'undefined') { registry[meta.name] = { meta, base: '' }; return; }
      registry[meta.name] = { meta, base: scriptBase };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => attach(meta.name));
      else attach(meta.name);
    },
    get(name) { return registry[name] && registry[name].meta; },
    lists,
    bind(form, meta, base) { prepare(meta); bind(form, meta, base || location.pathname); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
