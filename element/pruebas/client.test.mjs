// Pruebas del cliente declarativo (element.client.js) en node: mini lenguaje y cálculo con el mismo orden que el motor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../../src/element.client.js', import.meta.url), 'utf8');
const ctx = { console, URL };
ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src, ctx);
const EC = ctx.ElementClient;

const meta = {
  name: 'venta', fields: { subtotal: { type: 'decimal', computed: 1 }, impuestos: { type: 'decimal', computed: 1 }, total: { type: 'decimal', computed: 1 }, estado: { type: 'int' } },
  computes: [['subtotal', 'sum(renglones.importe)'], ['impuestos', 'round(subtotal * 0.16, 2)'], ['total', 'subtotal + impuestos']],
  virtuals: [['articulos', 'count(renglones)']], defaults: {}, refs: {}, parts: {},
  collections: { renglones: { fields: { importe: { type: 'decimal', computed: 1 } }, computes: [['importe', 'round(cantidad * precio, 2)']], virtuals: [], defaults: { precio: { ref: 'producto', field: 'precio1' } }, refs: {}, parts: {}, collections: {} } },
  operations: { cancelar: { when: { field: 'estado', in: [1, 2] }, confirm: '¿Cancelar?' } }, summaries: {}
};

test('mini lenguaje: aritmética, precedencia y funciones', () => {
  const f = (x, r = {}) => EC.compile(x)(r);
  assert.equal(f('1 + 2 * 3'), 7);
  assert.equal(f('(1 + 2) * 3'), 9);
  assert.equal(f('round(2.675, 2)'), 2.68);
  assert.equal(f('round(-2.5, 0)'), -3);
  assert.equal(f('abs(0 - 4)'), 4);
  assert.equal(f('if(a > 1, 10, 20)', { a: 2 }), 10);
  assert.equal(f('ifnull(x, 5)', {}), 5);
  assert.equal(f('a >= 1 and b < 2', { a: 1, b: 1 }), 1);
  assert.equal(f('not(a = 1) or a <> 1', { a: 1 }), 0);
  assert.equal(f('producto.precio1 * 2', { producto: { precio1: '3.5' } }), 7);
  assert.equal(f("estado = 'X'", { estado: 'X' }), 1);
  assert.equal(f('0.1 + 0.2'), 0.3);
});

test('next(), now() y today() son solo del servidor: no se compilan', () => {
  assert.equal(EC.compile('next(folio)'), null);
  assert.equal(EC.compile('if(1, now(), 0)'), null);
  assert.equal(EC.compile('a +'), null);
});

test('calc: filas, luego raíz, luego virtuales (igual que el motor)', () => {
  EC.register(meta);
  const m = EC.get('venta');
  const doc = { renglones: [{ cantidad: '2', precio: '10.5' }, { cantidad: '3', precio: '3.33' }, { cantidad: '', precio: '' }] };
  EC.calc(m, doc);
  assert.deepEqual(doc.renglones.map((r) => r.importe), [21, 9.99, 0]);
  assert.equal(doc.subtotal, 30.99);
  assert.equal(doc.impuestos, 4.96);
  assert.equal(doc.total, 35.95);
  assert.equal(doc.articulos, 3);
});

test('readDoc: filas de edit-table (DataArray con claves con punto) y colección desconocida', () => {
  const et = { DataArray: [{ 'producto.codigo': 'P1', cantidad: '2', precio: '10' }, { 'producto.codigo': '', cantidad: '', precio: '' }] };
  const fakeForm = (withEt) => ({
    id: '', querySelectorAll: (q) => (q === '[name]' ? [{ getAttribute: (a) => (a === 'name' ? 'notas' : null), value: 'x' }] : []),
    querySelector: (q) => (withEt && q === 'edit-table[name="renglones"]' ? et : null)
  });
  ctx.document = { querySelectorAll: () => [] };
  const m = EC.get('venta');
  const d = EC.readDoc(fakeForm(true), m);
  assert.equal(d.renglones.length, 1);
  assert.equal(d.renglones[0].producto.codigo, 'P1');
  EC.calc(m, d);
  assert.equal(d.total, 23.2);
  assert.equal(d.__partial, undefined);
  const d2 = EC.readDoc(fakeForm(false), m);
  assert.deepEqual(Array.from(d2.__partial), ['renglones']);
  // sin la colección en la vista no se recalcula la raíz: se conserva lo leído (data-el-value del documento guardado)
  d2.total = 99; d2.estado = 1;
  EC.calc(m, d2);
  assert.equal(d2.total, 99);
  assert.equal(d2.articulos, undefined);
});

test('hours() y days() son solo del servidor', () => {
  assert.equal(EC.compile('hours(now(), fecha)'), null);
  assert.equal(EC.compile('days(a, b)'), null);
});

test('1.4: null, textos y agregados con expresión y condición', () => {
  const st = { fields: { a: { type: 'decimal' }, serie: { type: 'string' }, numero: { type: 'int' } }, collections: { p: { fields: { x: { type: 'decimal' }, y: { type: 'decimal' }, k: { type: 'string' }, ex: { type: 'bool' } } } } };
  const f = (x, r = {}) => EC.compile(x, st)(r);
  assert.equal(f('a = null', { a: 0 }), 0);
  assert.equal(f('a = null', { a: '' }), 1);
  assert.equal(f('a != null and a > 1', { a: '2' }), 1);
  assert.equal(f('isnull(serie)', {}), 1);
  assert.equal(f("concat(serie, '-', padleft(numero, 6, '0'), ' ', cliente.nombre)", { serie: '007', numero: '12', cliente: { nombre: 'Uno' } }), '007-000012 Uno');
  assert.equal(f("concat('x', a, null)", { a: '10.50' }), 'x10.5');
  assert.equal(f("padright('ab', 4, '.')"), 'ab..');
  assert.equal(f('upper(trim(serie))', { serie: ' ab ' }), 'AB');
  assert.equal(f("if(a > 3, 'alto', 'bajo')", { a: 5 }), 'alto');
  const p = [{ x: 2, y: 3, k: 'a', ex: 0 }, { x: '1', y: '4.5', k: 'b', ex: 1 }];
  assert.equal(f('sum(p, x * y)', { p }), 10.5);
  assert.equal(f('sum(p, x, ex = 0 or isnull(ex))', { p }), 2);
  assert.equal(f("count(p, k = 'b')", { p }), 1);
  assert.equal(f('max(p, x * 10)', { p }), 20);
  assert.equal(f('sum(p, x)', {}), 0);
  for (const x of ["user()", "var('X', 1)", 'addDays(fecha, 3)', 'input.motivo', "concat('a', previous.estado)"]) assert.equal(EC.compile(x, st), null, x);
});

test('1.4: el resultado de un campo numérico es número aunque el formulario dé texto', () => {
  const m = { name: 'n', fields: { a: { type: 'decimal' }, b: { type: 'decimal' }, t: { type: 'decimal' } }, computes: [['t', 'if(a > 1, b, 0)']], virtuals: [['v', "if(a > 1, 'sí', 'no')", 'string']], collections: {}, parts: {} };
  EC.register(m);
  const d = { a: '2', b: '3.50' };
  EC.calc(EC.get('n'), d);
  assert.equal(d.t, 3.5); assert.equal(d.v, 'sí');
});
