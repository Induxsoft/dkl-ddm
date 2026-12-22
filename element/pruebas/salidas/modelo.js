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

export class DocVenta {
  static schema = {"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":0},"estado":{"type":"int","required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"notas":{"type":"memo","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","folio","total"],"keys":[["sys_guid"],["serie","folio"]],"fixed":{},"virtuals":{"articulos":{"type":"int","expr":"count(partidas)"}},"computes":{"total":"sum(partidas.importe)"},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"parts":{"domicilio":{"entity":"domicilio","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"calle":{"type":"string","size":100,"required":0,"protected":0},"ciudad":{"type":"string","size":60,"required":0,"protected":0},"cp":{"type":"string","size":10,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{"etiqueta":{"type":"string","expr":"ciudad"}},"computes":{},"refs":{},"parts":{},"collections":{}}},"collections":{"partidas":{"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","importe"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{"importe":"round(cantidad * precio, 2)"},"refs":{"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"name":"DocVenta","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"cancelar":{"standard":0,"write":1,"action":"VD14","when":{"field":"estado","in":[1,2]}},"calcular":{"standard":0,"write":0,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [['total', (r) => _n(_agg(r['partidas'], 'importe', 'sum'))]], virtuals: [['articulos', (r) => _n(_agg(r['partidas'], '', 'count'))]], collections: {'partidas': {computes: [['importe', (r) => _n(_round(_v(r['cantidad']) * _v(r['precio']), 2))]], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(DocVenta.schema), _copy(data || {}));
  }
  static blank() { return new DocVenta(); }
  static from(json) { return new DocVenta(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return DocVenta.schema.protected.slice(); }
  get protectedFields() { return DocVenta.protectedFields; }
  toJSON() { return _plain(this, DocVenta.schema); }
  canDo(op) {
    const o = DocVenta.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, DocVenta.calc);
    _virtuals(this, DocVenta.calc);
    return this;
  }
}

export class Factura {
  static schema = {"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":1},"estado":{"type":"int","required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"notas":{"type":"memo","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","folio","documento","total"],"keys":[["sys_guid"],["serie","folio"]],"fixed":{"documento":4},"virtuals":{"articulos":{"type":"int","expr":"count(partidas)"}},"computes":{"total":"sum(partidas.importe)"},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"parts":{"domicilio":{"entity":"domicilio","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"calle":{"type":"string","size":100,"required":0,"protected":0},"ciudad":{"type":"string","size":60,"required":0,"protected":0},"cp":{"type":"string","size":10,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{"etiqueta":{"type":"string","expr":"ciudad"}},"computes":{},"refs":{},"parts":{},"collections":{}}},"collections":{"partidas":{"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","importe"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{"importe":"round(cantidad * precio, 2)"},"refs":{"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"name":"Factura","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"cancelar":{"standard":0,"write":1,"action":"VD14","when":{"field":"estado","in":[1,2]}},"calcular":{"standard":0,"write":0,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [['total', (r) => _n(_agg(r['partidas'], 'importe', 'sum'))]], virtuals: [['articulos', (r) => _n(_agg(r['partidas'], '', 'count'))]], collections: {'partidas': {computes: [['importe', (r) => _n(_round(_v(r['cantidad']) * _v(r['precio']), 2))]], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(Factura.schema), _copy(data || {}));
  }
  static blank() { return new Factura(); }
  static from(json) { return new Factura(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return Factura.schema.protected.slice(); }
  get protectedFields() { return Factura.protectedFields; }
  toJSON() { return _plain(this, Factura.schema); }
  canDo(op) {
    const o = Factura.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, Factura.calc);
    _virtuals(this, Factura.calc);
    return this;
  }
}

export class NotaCredito {
  static schema = {"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":1},"estado":{"type":"int","required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"notas":{"type":"memo","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","folio","documento","total"],"keys":[["sys_guid"],["serie","folio"]],"fixed":{"documento":5},"virtuals":{"articulos":{"type":"int","expr":"count(partidas)"}},"computes":{"total":"sum(partidas.importe)"},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"parts":{"domicilio":{"entity":"domicilio","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"calle":{"type":"string","size":100,"required":0,"protected":0},"ciudad":{"type":"string","size":60,"required":0,"protected":0},"cp":{"type":"string","size":10,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{"etiqueta":{"type":"string","expr":"ciudad"}},"computes":{},"refs":{},"parts":{},"collections":{}}},"collections":{"partidas":{"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","importe"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{"importe":"round(cantidad * precio, 2)"},"refs":{"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"name":"NotaCredito","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"calcular":{"standard":0,"write":0,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [['total', (r) => _n(_agg(r['partidas'], 'importe', 'sum'))]], virtuals: [['articulos', (r) => _n(_agg(r['partidas'], '', 'count'))]], collections: {'partidas': {computes: [['importe', (r) => _n(_round(_v(r['cantidad']) * _v(r['precio']), 2))]], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(NotaCredito.schema), _copy(data || {}));
  }
  static blank() { return new NotaCredito(); }
  static from(json) { return new NotaCredito(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return NotaCredito.schema.protected.slice(); }
  get protectedFields() { return NotaCredito.protectedFields; }
  toJSON() { return _plain(this, NotaCredito.schema); }
  canDo(op) {
    const o = NotaCredito.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, NotaCredito.calc);
    _virtuals(this, NotaCredito.calc);
    return this;
  }
}

export class VentaMostrador {
  static schema = {"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"int","required":0,"protected":0},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":1},"statusadministrativo":{"type":"int","required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"notas":{"type":"memo","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","documento","total"],"keys":[["sys_guid"]],"fixed":{"documento":7},"virtuals":{"horas":{"type":"decimal","expr":"hours(now(), fecha)"},"dias":{"type":"int","expr":"days(today(), fecha)"}},"computes":{"total":"sum(partidas.importe)"},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}},"idomicilio":{"entity":"domicilio","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{"partidas":{"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","importe"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{"importe":"round(cantidad * precio, 2)"},"refs":{"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"name":"VentaMostrador","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"calcular":{"standard":0,"write":0,"action":"","when":null},"anular":{"standard":0,"write":1,"action":"","when":{"field":"documento","in":[7]}}},"untranslated":["horas","dias"]};
  static calc = {computes: [['total', (r) => _n(_agg(r['partidas'], 'importe', 'sum'))]], virtuals: [], collections: {'partidas': {computes: [['importe', (r) => _n(_round(_v(r['cantidad']) * _v(r['precio']), 2))]], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(VentaMostrador.schema), _copy(data || {}));
  }
  static blank() { return new VentaMostrador(); }
  static from(json) { return new VentaMostrador(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return VentaMostrador.schema.protected.slice(); }
  get protectedFields() { return VentaMostrador.protectedFields; }
  toJSON() { return _plain(this, VentaMostrador.schema); }
  canDo(op) {
    const o = VentaMostrador.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, VentaMostrador.calc);
    _virtuals(this, VentaMostrador.calc);
    return this;
  }
}

export class PartidaVenta {
  static schema = {"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{"horas":{"type":"decimal","expr":"hours(now(), venta.fecha)"}},"computes":{},"refs":{"venta":{"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}},"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"PartidaVenta","operations":{"read":{"standard":1,"write":0,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null}},"untranslated":["horas"]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(PartidaVenta.schema), _copy(data || {}));
  }
  static blank() { return new PartidaVenta(); }
  static from(json) { return new PartidaVenta(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return PartidaVenta.schema.protected.slice(); }
  get protectedFields() { return PartidaVenta.protectedFields; }
  toJSON() { return _plain(this, PartidaVenta.schema); }
  canDo(op) {
    const o = PartidaVenta.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, PartidaVenta.calc);
    _virtuals(this, PartidaVenta.calc);
    return this;
  }
}

export class VentaConGanchos {
  static schema = {"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":1},"estado":{"type":"int","required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1},"notas":{"type":"memo","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","folio","documento","total"],"keys":[["sys_guid"],["serie","folio"]],"fixed":{"documento":4},"virtuals":{"articulos":{"type":"int","expr":"count(partidas)"}},"computes":{"total":"sum(partidas.importe)"},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"parts":{"domicilio":{"entity":"domicilio","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"calle":{"type":"string","size":100,"required":0,"protected":0},"ciudad":{"type":"string","size":60,"required":0,"protected":0},"cp":{"type":"string","size":10,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{"etiqueta":{"type":"string","expr":"ciudad"}},"computes":{},"refs":{},"parts":{},"collections":{}}},"collections":{"partidas":{"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","importe"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{"importe":"round(cantidad * precio, 2)"},"refs":{"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"name":"VentaConGanchos","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"cancelar":{"standard":0,"write":1,"action":"VD14","when":{"field":"estado","in":[1,2]}},"calcular":{"standard":0,"write":0,"action":"","when":null},"rechazar":{"standard":0,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [['total', (r) => _n(_agg(r['partidas'], 'importe', 'sum'))]], virtuals: [['articulos', (r) => _n(_agg(r['partidas'], '', 'count'))]], collections: {'partidas': {computes: [['importe', (r) => _n(_round(_v(r['cantidad']) * _v(r['precio']), 2))]], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(VentaConGanchos.schema), _copy(data || {}));
  }
  static blank() { return new VentaConGanchos(); }
  static from(json) { return new VentaConGanchos(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return VentaConGanchos.schema.protected.slice(); }
  get protectedFields() { return VentaConGanchos.protectedFields; }
  toJSON() { return _plain(this, VentaConGanchos.schema); }
  canDo(op) {
    const o = VentaConGanchos.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, VentaConGanchos.calc);
    _virtuals(this, VentaConGanchos.calc);
    return this;
  }
}

export class Cliente {
  static schema = {"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0},"limite":{"type":"decimal","scale":2,"required":0,"protected":0},"activo":{"type":"bool","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"Cliente","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(Cliente.schema), _copy(data || {}));
  }
  static blank() { return new Cliente(); }
  static from(json) { return new Cliente(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return Cliente.schema.protected.slice(); }
  get protectedFields() { return Cliente.protectedFields; }
  toJSON() { return _plain(this, Cliente.schema); }
  canDo(op) {
    const o = Cliente.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, Cliente.calc);
    _virtuals(this, Cliente.calc);
    return this;
  }
}

export class Cotizacion {
  static schema = {"entity":"cotizacion","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"clave":{"type":"string","size":20,"required":0,"protected":1},"serie":{"type":"string","size":5,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":0},"aprobada":{"type":"bool","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","clave"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{"lineas":{"entity":"dcotizacion","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"concepto":{"type":"string","size":60,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":1}},"protected":["sys_pk","sys_guid","sys_recver","precio"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"name":"Cotizacion","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"aprobar":{"standard":0,"write":1,"action":"","when":{"field":"aprobada","in":[0]}}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {'lineas': {computes: [], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(Cotizacion.schema), _copy(data || {}));
  }
  static blank() { return new Cotizacion(); }
  static from(json) { return new Cotizacion(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return Cotizacion.schema.protected.slice(); }
  get protectedFields() { return Cotizacion.protectedFields; }
  toJSON() { return _plain(this, Cotizacion.schema); }
  canDo(op) {
    const o = Cotizacion.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, Cotizacion.calc);
    _virtuals(this, Cotizacion.calc);
    return this;
  }
}

export class Producto {
  static schema = {"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{},"name":"Producto","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(Producto.schema), _copy(data || {}));
  }
  static blank() { return new Producto(); }
  static from(json) { return new Producto(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return Producto.schema.protected.slice(); }
  get protectedFields() { return Producto.protectedFields; }
  toJSON() { return _plain(this, Producto.schema); }
  canDo(op) {
    const o = Producto.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, Producto.calc);
    _virtuals(this, Producto.calc);
    return this;
  }
}

export class CotizacionCarrera {
  static schema = {"entity":"cotizacion","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"clave":{"type":"string","size":20,"required":0,"protected":1},"serie":{"type":"string","size":5,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":0},"aprobada":{"type":"bool","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","clave"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{"lineas":{"entity":"dcotizacion","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"concepto":{"type":"string","size":60,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":1}},"protected":["sys_pk","sys_guid","sys_recver","precio"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"name":"CotizacionCarrera","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"aprobar":{"standard":0,"write":1,"action":"","when":{"field":"aprobada","in":[0]}}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {'lineas': {computes: [], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(CotizacionCarrera.schema), _copy(data || {}));
  }
  static blank() { return new CotizacionCarrera(); }
  static from(json) { return new CotizacionCarrera(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return CotizacionCarrera.schema.protected.slice(); }
  get protectedFields() { return CotizacionCarrera.protectedFields; }
  toJSON() { return _plain(this, CotizacionCarrera.schema); }
  canDo(op) {
    const o = CotizacionCarrera.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, CotizacionCarrera.calc);
    _virtuals(this, CotizacionCarrera.calc);
    return this;
  }
}

export class ProductoPriv {
  static schema = {"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{},"name":"ProductoPriv","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"V9002","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(ProductoPriv.schema), _copy(data || {}));
  }
  static blank() { return new ProductoPriv(); }
  static from(json) { return new ProductoPriv(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return ProductoPriv.schema.protected.slice(); }
  get protectedFields() { return ProductoPriv.protectedFields; }
  toJSON() { return _plain(this, ProductoPriv.schema); }
  canDo(op) {
    const o = ProductoPriv.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, ProductoPriv.calc);
    _virtuals(this, ProductoPriv.calc);
    return this;
  }
}

export class ClienteApi {
  static schema = {"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{},"name":"ClienteApi","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(ClienteApi.schema), _copy(data || {}));
  }
  static blank() { return new ClienteApi(); }
  static from(json) { return new ClienteApi(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return ClienteApi.schema.protected.slice(); }
  get protectedFields() { return ClienteApi.protectedFields; }
  toJSON() { return _plain(this, ClienteApi.schema); }
  canDo(op) {
    const o = ClienteApi.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, ClienteApi.calc);
    _virtuals(this, ClienteApi.calc);
    return this;
  }
}

export class ClienteSinLimite {
  static schema = {"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0},"activo":{"type":"bool","required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"ClienteSinLimite","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(ClienteSinLimite.schema), _copy(data || {}));
  }
  static blank() { return new ClienteSinLimite(); }
  static from(json) { return new ClienteSinLimite(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return ClienteSinLimite.schema.protected.slice(); }
  get protectedFields() { return ClienteSinLimite.protectedFields; }
  toJSON() { return _plain(this, ClienteSinLimite.schema); }
  canDo(op) {
    const o = ClienteSinLimite.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, ClienteSinLimite.calc);
    _virtuals(this, ClienteSinLimite.calc);
    return this;
  }
}

export class ClienteBreve {
  static schema = {"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["clave"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{},"name":"ClienteBreve","operations":{"create":{"standard":1,"write":1,"action":"","when":null},"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {}};
  constructor(data) {
    Object.assign(this, _blank(ClienteBreve.schema), _copy(data || {}));
  }
  static blank() { return new ClienteBreve(); }
  static from(json) { return new ClienteBreve(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return ClienteBreve.schema.protected.slice(); }
  get protectedFields() { return ClienteBreve.protectedFields; }
  toJSON() { return _plain(this, ClienteBreve.schema); }
  canDo(op) {
    const o = ClienteBreve.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, ClienteBreve.calc);
    _virtuals(this, ClienteBreve.calc);
    return this;
  }
}

export class FacturaPublica {
  static schema = {"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"int","required":0,"protected":1},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":1},"estado":{"type":"int","required":0,"protected":0},"total":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","folio","documento","total"],"keys":[["sys_guid"],["serie","folio"]],"fixed":{"documento":4},"virtuals":{"articulos":{"type":"int","expr":"count(partidas)"}},"computes":{"total":"sum(partidas.importe)"},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"nombre":{"type":"string","size":100,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"zona":{"entity":"zona","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"clave":{"type":"string","size":10,"required":1,"protected":0},"nombre":{"type":"string","size":60,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"parts":{"domicilio":{"entity":"domicilio","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"calle":{"type":"string","size":100,"required":0,"protected":0},"ciudad":{"type":"string","size":60,"required":0,"protected":0},"cp":{"type":"string","size":10,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{"etiqueta":{"type":"string","expr":"ciudad"}},"computes":{},"refs":{},"parts":{},"collections":{}}},"collections":{"partidas":{"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0},"precio":{"type":"decimal","scale":2,"required":0,"protected":0},"importe":{"type":"decimal","scale":2,"required":0,"protected":1,"computed":1}},"protected":["sys_pk","sys_guid","sys_recver","importe"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{"importe":"round(cantidad * precio, 2)"},"refs":{"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0},"descripcion":{"type":"string","size":100,"required":0,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"name":"FacturaPublica","operations":{"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"delete":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null},"cancelar":{"standard":0,"write":1,"action":"VD14","when":{"field":"estado","in":[1,2]}},"calcular":{"standard":0,"write":0,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [['total', (r) => _n(_agg(r['partidas'], 'importe', 'sum'))]], virtuals: [['articulos', (r) => _n(_agg(r['partidas'], '', 'count'))]], collections: {'partidas': {computes: [['importe', (r) => _n(_round(_v(r['cantidad']) * _v(r['precio']), 2))]], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(FacturaPublica.schema), _copy(data || {}));
  }
  static blank() { return new FacturaPublica(); }
  static from(json) { return new FacturaPublica(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return FacturaPublica.schema.protected.slice(); }
  get protectedFields() { return FacturaPublica.protectedFields; }
  toJSON() { return _plain(this, FacturaPublica.schema); }
  canDo(op) {
    const o = FacturaPublica.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, FacturaPublica.calc);
    _virtuals(this, FacturaPublica.calc);
    return this;
  }
}

export class VentaResumen {
  static schema = {"entity":"venta","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"serie":{"type":"string","size":10,"required":0,"protected":0},"folio":{"type":"int","required":0,"protected":0},"fecha":{"type":"datetime","required":0,"protected":0},"documento":{"type":"int","required":0,"protected":1},"total":{"type":"decimal","scale":2,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver","documento"],"keys":[["sys_guid"]],"fixed":{"documento":4},"virtuals":{},"computes":{},"refs":{"cliente":{"entity":"cliente","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{"partidas":{"entity":"dventa","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"sys_recver":{"type":"int","required":0,"protected":1},"cantidad":{"type":"decimal","scale":4,"required":0,"protected":0}},"protected":["sys_pk","sys_guid","sys_recver"],"keys":[["sys_guid"]],"fixed":{},"virtuals":{},"computes":{},"refs":{"producto":{"entity":"producto","fields":{"sys_pk":{"type":"int","required":0,"protected":1},"sys_guid":{"type":"string","size":32,"required":1,"protected":1},"codigo":{"type":"string","size":20,"required":1,"protected":0}},"protected":["sys_pk","sys_guid"],"keys":[["codigo"]],"fixed":{},"virtuals":{},"computes":{},"refs":{},"parts":{},"collections":{}}},"parts":{},"collections":{}}},"name":"VentaResumen","operations":{"read":{"standard":1,"write":0,"action":"","when":null},"update":{"standard":1,"write":1,"action":"","when":null},"list":{"standard":1,"write":0,"action":"","when":null},"blank":{"standard":1,"write":0,"action":"","when":null},"save":{"standard":1,"write":1,"action":"","when":null}},"untranslated":[]};
  static calc = {computes: [], virtuals: [], collections: {'partidas': {computes: [], virtuals: [], collections: {}}}};
  constructor(data) {
    Object.assign(this, _blank(VentaResumen.schema), _copy(data || {}));
  }
  static blank() { return new VentaResumen(); }
  static from(json) { return new VentaResumen(typeof json === 'string' ? JSON.parse(json) : json); }
  static get protectedFields() { return VentaResumen.schema.protected.slice(); }
  get protectedFields() { return VentaResumen.protectedFields; }
  toJSON() { return _plain(this, VentaResumen.schema); }
  canDo(op) {
    const o = VentaResumen.schema.operations[op];
    if (!o) return false;
    if (!o.when) return true;
    const v = this[o.when.field];
    if (v === null || v === undefined || v === '') return !!o.when.nullok;
    return o.when.in.some((x) => x == v);
  }
  recalc() {
    _computes(this, VentaResumen.calc);
    _virtuals(this, VentaResumen.calc);
    return this;
  }
}
