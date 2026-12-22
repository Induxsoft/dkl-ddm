// Generado por element.js.dkh (ddm-element) a partir de la forma canónica. No editar a mano.
const _v = (v) => (v === null || v === undefined || v === '') ? 0 : (typeof v === 'boolean' ? (v ? 1 : 0) : ((typeof v === 'string' && v.trim() !== '' && !isNaN(v)) ? Number(v) : v));
const _n = (v) => (typeof v === 'boolean' ? (v ? 1 : 0) : v);
const _fix = (x) => Math.round(x * 1e10) / 1e10;
const _round = (x, d) => { const f = Math.pow(10, d); const y = _fix(x * f); return x < 0 ? -Math.trunc(-y + 0.5) / f : Math.trunc(y + 0.5) / f; };
const _agg = (rows, f, fn) => {
  rows = Array.isArray(rows) ? rows : [];
  if (fn === 'count') return rows.length;
  let acc = 0;
  rows.forEach((r, i) => {
    const x = _v(r ? r[f] : 0);
    if (i === 0 && (fn === 'min' || fn === 'max')) acc = x;
    if (fn === 'sum' || fn === 'avg') acc = _fix(acc + x);
    if (fn === 'min' && x < acc) acc = x;
    if (fn === 'max' && x > acc) acc = x;
  });
  return (fn === 'avg' && rows.length) ? acc / rows.length : acc;
};
const _ifnull = (v, d) => (v === null || v === undefined) ? d : _v(v);
const _if = (c, a, b) => (c ? a : b);
const _not = (x) => (x ? 0 : 1);
const _g = (r, p) => p.split('.').reduce((a, k) => (a === null || a === undefined) ? null : a[k], r);
const _nul = (v) => v === null || v === undefined || v === '';
const _z = (v) => _nul(v) ? null : _v(v);
const _div = (a, b) => (_v(b) === 0 ? 0 : _v(a) / _v(b));
const _t = (v) => _nul(v) ? '' : (typeof v === 'boolean' ? (v ? '1' : '0') : (typeof v === 'number' ? String(_fix(v)) : String(v)));
const _concat = (...a) => a.map(_t).join('');
const _upper = (v) => _nul(v) ? null : _t(v).toUpperCase();
const _lower = (v) => _nul(v) ? null : _t(v).toLowerCase();
const _trim = (v) => _nul(v) ? null : _t(v).trim();
const _padleft = (v, n, c) => _t(v).padStart(n, c === undefined ? ' ' : _t(c));
const _padright = (v, n, c) => _t(v).padEnd(n, c === undefined ? ' ' : _t(c));
const _agg14 = (rows, e, c, fn) => {
  rows = (Array.isArray(rows) ? rows : []).filter((r) => !c || c(r));
  return fn === 'count' ? rows.length : _agg(rows.map((r) => ({ v: e(r) })).filter((r) => fn === 'sum' || !_nul(r.v)), 'v', fn);
};
const _pad = (n) => String(n).padStart(2, '0');
const _iso = (d, t) => {
  const D = d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
  const T = _pad(d.getHours()) + ':' + _pad(d.getMinutes()) + ':' + _pad(d.getSeconds());
  return t === 'date' ? D : (t === 'time' ? T : D + 'T' + T);
};
const _copy = (o) => (o === null || o === undefined) ? o : JSON.parse(JSON.stringify(o));
function _blank(s) {
  const o = {};
  for (const k of Object.keys(s.fields)) o[k] = null;
  for (const [k, v] of Object.entries(s.fixed || {})) o[k] = v;
  for (const k of Object.keys(s.refs || {})) o[k] = null;
  for (const k of Object.keys(s.parts || {})) o[k] = null;
  for (const k of Object.keys(s.collections || {})) o[k] = [];
  for (const k of Object.keys(s.virtuals || {})) o[k] = null;
  return o;
}
function _plain(row, s) {
  if (row === null || row === undefined) return null;
  const o = {};
  for (const [k, f] of Object.entries(s.fields)) {
    if (!(k in row)) continue;
    let v = row[k];
    if (f.type === 'bool' && v !== null && v !== undefined) v = v ? 1 : 0;
    if (v instanceof Date) v = _iso(v, f.type);
    o[k] = v;
  }
  for (const [k, v] of Object.entries(s.fixed || {})) o[k] = v;
  for (const [k, sub] of Object.entries(s.refs || {})) if (k in row) o[k] = (typeof row[k] === 'object') ? _plain(row[k], sub) : row[k];
  for (const [k, sub] of Object.entries(s.parts || {})) if (k in row) o[k] = _plain(row[k], sub);
  for (const [k, sub] of Object.entries(s.collections || {})) if (k in row) o[k] = (row[k] || []).map((r) => _plain(r, sub));
  for (const k of Object.keys(s.virtuals || {})) if (k in row) o[k] = row[k];
  return o;
}
function _computes(row, c) {
  if (!row) return;
  for (const [k, sub] of Object.entries(c.collections)) for (const r of (row[k] || [])) _computes(r, sub);
  for (const [f, fn] of c.computes) row[f] = fn(row);
}
function _virtuals(row, c) {
  if (!row) return;
  for (const [k, sub] of Object.entries(c.collections)) for (const r of (row[k] || [])) _virtuals(r, sub);
  for (const [f, fn] of c.virtuals) row[f] = fn(row);
}

export class V14Grupo {
  static schema = {"entity":"v14_grupo","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0},"region":{"type":"string","size":20,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{},"name":"V14Grupo","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Grupo.schema), _copy(data || {}));
  }
  static blank() { return new V14Grupo(); }
  static from(json) { return new V14Grupo(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Grupo.schema.protected.slice(); }
  get protectedFields() { return V14Grupo.protectedFields; }
  toJSON() { return _plain(this, V14Grupo.schema); }
  canDo(op) {
    const o = V14Grupo.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Grupo.calc);
    _virtuals(this, V14Grupo.calc);
    return this;
  }
}

export class V14Cliente {
  static schema = {"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":0,"protected":0},"rfc":{"type":"string","size":20,"required":0,"protected":0},"dias_credito":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"activo":{"type":"bool","required":0,"protected":0},"tipo":{"type":"int","required":0,"protected":0},"opciones":{"type":"json","required":0,"protected":0},"foto":{"type":"string","size":200,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"grupo":{"entity":"v14_grupo","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0},"region":{"type":"string","size":20,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Cliente","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Cliente.schema), _copy(data || {}));
  }
  static blank() { return new V14Cliente(); }
  static from(json) { return new V14Cliente(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Cliente.schema.protected.slice(); }
  get protectedFields() { return V14Cliente.protectedFields; }
  toJSON() { return _plain(this, V14Cliente.schema); }
  canDo(op) {
    const o = V14Cliente.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Cliente.calc);
    _virtuals(this, V14Cliente.calc);
    return this;
  }
}

export class V14Mio {
  static schema = {"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":0,"protected":0},"rfc":{"type":"string","size":20,"required":0,"protected":0},"dias_credito":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"activo":{"type":"bool","required":0,"protected":0},"tipo":{"type":"int","required":0,"protected":0},"opciones":{"type":"memo","required":0,"protected":0},"foto":{"type":"string","size":200,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"grupo":{"entity":"v14_grupo","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"region":{"type":"string","size":20,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Mio","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Mio.schema), _copy(data || {}));
  }
  static blank() { return new V14Mio(); }
  static from(json) { return new V14Mio(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Mio.schema.protected.slice(); }
  get protectedFields() { return V14Mio.protectedFields; }
  toJSON() { return _plain(this, V14Mio.schema); }
  canDo(op) {
    const o = V14Mio.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Mio.calc);
    _virtuals(this, V14Mio.calc);
    return this;
  }
}

export class V14Consulta {
  static schema = {"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":0,"protected":0},"rfc":{"type":"string","size":20,"required":0,"protected":0},"dias_credito":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"activo":{"type":"bool","required":0,"protected":0},"tipo":{"type":"int","required":0,"protected":0},"opciones":{"type":"memo","required":0,"protected":0},"foto":{"type":"string","size":200,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"igrupo":{"entity":"v14_grupo","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Consulta","operations":{"read":{"standard":1,"write":0,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Consulta.schema), _copy(data || {}));
  }
  static blank() { return new V14Consulta(); }
  static from(json) { return new V14Consulta(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Consulta.schema.protected.slice(); }
  get protectedFields() { return V14Consulta.protectedFields; }
  toJSON() { return _plain(this, V14Consulta.schema); }
  canDo(op) {
    const o = V14Consulta.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Consulta.calc);
    _virtuals(this, V14Consulta.calc);
    return this;
  }
}

export class V14Consulta2 {
  static schema = {"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":0,"protected":0},"dias_credito":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"activo":{"type":"bool","required":0,"protected":0},"tipo":{"type":"int","required":0,"protected":0},"opciones":{"type":"memo","required":0,"protected":0},"foto":{"type":"string","size":200,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"igrupo":{"entity":"v14_grupo","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Consulta2","operations":{"read":{"standard":1,"write":0,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Consulta2.schema), _copy(data || {}));
  }
  static blank() { return new V14Consulta2(); }
  static from(json) { return new V14Consulta2(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Consulta2.schema.protected.slice(); }
  get protectedFields() { return V14Consulta2.protectedFields; }
  toJSON() { return _plain(this, V14Consulta2.schema); }
  canDo(op) {
    const o = V14Consulta2.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Consulta2.calc);
    _virtuals(this, V14Consulta2.calc);
    return this;
  }
}

export class V14ClienteVer {
  static schema = {"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":0,"protected":0},"rfc":{"type":"string","size":20,"required":0,"protected":0},"dias_credito":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"activo":{"type":"bool","required":0,"protected":0},"tipo":{"type":"int","required":0,"protected":0},"opciones":{"type":"json","required":0,"protected":0},"foto":{"type":"string","size":200,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"grupo":{"entity":"v14_grupo","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0},"region":{"type":"string","size":20,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14ClienteVer","operations":{"read":{"standard":1,"write":0,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14ClienteVer.schema), _copy(data || {}));
  }
  static blank() { return new V14ClienteVer(); }
  static from(json) { return new V14ClienteVer(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14ClienteVer.schema.protected.slice(); }
  get protectedFields() { return V14ClienteVer.protectedFields; }
  toJSON() { return _plain(this, V14ClienteVer.schema); }
  canDo(op) {
    const o = V14ClienteVer.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14ClienteVer.calc);
    _virtuals(this, V14ClienteVer.calc);
    return this;
  }
}

export class V14Doc {
  static schema = {"entity":"v14_doc","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"string","size":20,"required":0,"protected":0},"numero":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"vence":{"type":"date","required":0,"protected":0},"estado":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"referencia":{"type":"string","size":60,"required":0,"protected":0},"notas":{"type":"string","size":200,"required":0,"protected":0},"usuario":{"type":"string","size":40,"required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"impuestos":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"mayor":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"cancelado":{"type":"datetime","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","numero","total","impuestos","mayor"],"keys":[["serie","folio"]],"fixed":{},"virtuals":{"vencido":{"type":"int","expr":"if(vence != null and vence < today(), 1, 0)"},"titulo":{"type":"string","expr":"concat(serie, '-', padleft(numero, 6, '0'), ' ', cliente.nombre)"}},"computes":{"total":"sum(partidas, cantidad * precio)","impuestos":"round(sum(partidas, importe * 0.16, exento = 0 or isnull(exento)), 2)","mayor":"max(partidas, importe)"},"refs":{"cliente":{"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":0,"protected":0},"dias_credito":{"type":"int","required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"grupo":{"entity":"v14_grupo","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"region":{"type":"string","size":20,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"parts":{},"collections":{"partidas":{"entity":"v14_det","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"almacen":{"type":"int","required":0,"protected":0},"producto":{"type":"string","size":20,"required":0,"protected":0},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"exento":{"type":"bool","required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"cambio":{"type":"decimal","scale":4,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","importe","cambio"],"keys":[["almacen","producto"]],"fixed":{},"virtuals":{},"computes":{"importe":"cantidad * precio","cambio":"cantidad - previous.cantidad"},"refs":{},"parts":{},"collections":{}}},"name":"V14Doc","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"autorizar":{"standard":0,"write":1,"action":"V14A1","when":{"field":"estado","in":[0,1],"nullok":1}},"cancelar":{"standard":0,"write":1,"action":"V14A2","when":{"field":"estado","in":[1,2]}}},"untranslated":["vencido","partidas.cambio"]};
  static calc = {computes: [['total', (r) => _n(_agg14(r['partidas'], (r) => (_v(_g(r, 'cantidad')) * _v(_g(r, 'precio'))), null, 'sum'))], ['impuestos', (r) => _n(_round(_agg14(r['partidas'], (r) => (_v(_g(r, 'importe')) * 0.16), (r) => ((_v(_g(r, 'exento')) == 0) || _nul(_z(_g(r, 'exento')))), 'sum'), 2))], ['mayor', (r) => _n(_agg14(r['partidas'], (r) => _z(_g(r, 'importe')), null, 'max'))]], virtuals: [['titulo', (r) => _n(_concat(_g(r, 'serie'), '-', _padleft(_z(_g(r, 'numero')), 6, '0'), ' ', _g(r, 'cliente.nombre')))]], collections: {'partidas': {computes: [['importe', (r) => _n(_v(r['cantidad']) * _v(r['precio']))]], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(V14Doc.schema), _copy(data || {}));
  }
  static blank() { return new V14Doc(); }
  static from(json) { return new V14Doc(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Doc.schema.protected.slice(); }
  get protectedFields() { return V14Doc.protectedFields; }
  toJSON() { return _plain(this, V14Doc.schema); }
  canDo(op) {
    const o = V14Doc.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Doc.calc);
    _virtuals(this, V14Doc.calc);
    return this;
  }
}

export class V14Mask {
  static schema = {"entity":"v14_doc","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"string","size":20,"required":0,"protected":0},"numero":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"vence":{"type":"date","required":0,"protected":0},"estado":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"referencia":{"type":"string","size":60,"required":0,"protected":0},"notas":{"type":"string","size":200,"required":0,"protected":0},"usuario":{"type":"string","size":40,"required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":0},"impuestos":{"type":"decimal","scale":2,"required":0,"protected":0},"mayor":{"type":"decimal","scale":2,"required":0,"protected":0},"cancelado":{"type":"datetime","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","numero"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"icliente":{"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Mask","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Mask.schema), _copy(data || {}));
  }
  static blank() { return new V14Mask(); }
  static from(json) { return new V14Mask(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Mask.schema.protected.slice(); }
  get protectedFields() { return V14Mask.protectedFields; }
  toJSON() { return _plain(this, V14Mask.schema); }
  canDo(op) {
    const o = V14Mask.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Mask.calc);
    _virtuals(this, V14Mask.calc);
    return this;
  }
}

export class V14Marca {
  static schema = {"entity":"v14_doc","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"string","size":20,"required":0,"protected":0},"numero":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"vence":{"type":"date","required":0,"protected":0},"estado":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"referencia":{"type":"string","size":60,"required":0,"protected":0},"notas":{"type":"string","size":200,"required":0,"protected":0},"usuario":{"type":"string","size":40,"required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":0},"impuestos":{"type":"decimal","scale":2,"required":0,"protected":0},"mayor":{"type":"decimal","scale":2,"required":0,"protected":0},"cancelado":{"type":"datetime","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","numero"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"icliente":{"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Marca","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Marca.schema), _copy(data || {}));
  }
  static blank() { return new V14Marca(); }
  static from(json) { return new V14Marca(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Marca.schema.protected.slice(); }
  get protectedFields() { return V14Marca.protectedFields; }
  toJSON() { return _plain(this, V14Marca.schema); }
  canDo(op) {
    const o = V14Marca.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Marca.calc);
    _virtuals(this, V14Marca.calc);
    return this;
  }
}

export class V14Fisico {
  static schema = {"entity":"v14_doc","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"string","size":20,"required":0,"protected":0},"numero":{"type":"int","required":0,"protected":0},"fecha":{"type":"datetime","required":0,"protected":0},"vence":{"type":"date","required":0,"protected":0},"estado":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"referencia":{"type":"string","size":60,"required":0,"protected":0},"notas":{"type":"string","size":200,"required":0,"protected":0},"usuario":{"type":"string","size":40,"required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":0},"impuestos":{"type":"decimal","scale":2,"required":0,"protected":0},"mayor":{"type":"decimal","scale":2,"required":0,"protected":0},"cancelado":{"type":"datetime","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"icliente":{"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Fisico","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Fisico.schema), _copy(data || {}));
  }
  static blank() { return new V14Fisico(); }
  static from(json) { return new V14Fisico(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Fisico.schema.protected.slice(); }
  get protectedFields() { return V14Fisico.protectedFields; }
  toJSON() { return _plain(this, V14Fisico.schema); }
  canDo(op) {
    const o = V14Fisico.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Fisico.calc);
    _virtuals(this, V14Fisico.calc);
    return this;
  }
}

export class V14Fisico2 {
  static schema = {"entity":"v14_doc","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"string","size":20,"required":0,"protected":0},"numero":{"type":"int","required":0,"protected":0},"fecha":{"type":"datetime","required":0,"protected":0},"vence":{"type":"date","required":0,"protected":0},"estado":{"type":"int","required":0,"protected":0},"vendedor":{"type":"int","required":0,"protected":0},"referencia":{"type":"string","size":60,"required":0,"protected":0},"notas":{"type":"string","size":200,"required":0,"protected":0},"usuario":{"type":"string","size":40,"required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":0},"impuestos":{"type":"decimal","scale":2,"required":0,"protected":0},"mayor":{"type":"decimal","scale":2,"required":0,"protected":0},"cancelado":{"type":"datetime","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"icliente":{"entity":"v14_cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"V14Fisico2","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Fisico2.schema), _copy(data || {}));
  }
  static blank() { return new V14Fisico2(); }
  static from(json) { return new V14Fisico2(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Fisico2.schema.protected.slice(); }
  get protectedFields() { return V14Fisico2.protectedFields; }
  toJSON() { return _plain(this, V14Fisico2.schema); }
  canDo(op) {
    const o = V14Fisico2.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Fisico2.calc);
    _virtuals(this, V14Fisico2.calc);
    return this;
  }
}

export class V14Mov {
  static schema = {"entity":"v14_mov","fields":{"id":{"type":"int","required":0,"protected":0},"clave":{"type":"string","size":20,"required":0,"protected":0},"monto":{"type":"decimal","scale":2,"required":0,"protected":0}},"protected":[],"keys":[["id"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{},"name":"V14Mov","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(V14Mov.schema), _copy(data || {}));
  }
  static blank() { return new V14Mov(); }
  static from(json) { return new V14Mov(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return V14Mov.schema.protected.slice(); }
  get protectedFields() { return V14Mov.protectedFields; }
  toJSON() { return _plain(this, V14Mov.schema); }
  canDo(op) {
    const o = V14Mov.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, V14Mov.calc);
    _virtuals(this, V14Mov.calc);
    return this;
  }
}
