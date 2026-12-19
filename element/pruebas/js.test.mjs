// Prueba del módulo JS generado por element.js.dkh.
// Antes: (desde pruebas/modelo) /opt/devkron2/dkl ../generadores.dkl model=ventas.ddm -hide-log
// Luego: node --test pruebas/js.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Factura, NotaCredito, Cliente } from './salidas/modelo.js';

const vm = JSON.parse(readFileSync(new URL('./salidas/factura.viewmodel.json', import.meta.url), 'utf8'));

test('Factura desde el viewmodel: recalc da total = suma de importes', () => {
  const f = new Factura(vm.documento.output);
  f.partidas[0].cantidad = 4;
  f.partidas[1].precio = 10.25;
  f.recalc();
  assert.equal(f.partidas[0].importe, 4 * 25.5);
  assert.equal(f.partidas[1].importe, 30.75);
  assert.equal(f.total, f.partidas[0].importe + f.partidas[1].importe);
  assert.equal(f.articulos, 2);
});

test('recalc sobre el viewmodel sin cambios reproduce los valores del servidor', () => {
  const f = new Factura(vm.documento.output).recalc();
  assert.deepEqual(f.toJSON(), vm.documento.output);
});

test('round comercial (2.675 -> 2.68) y negativos', () => {
  const f = new Factura({ partidas: [{ cantidad: 1, precio: 2.675 }, { cantidad: -1, precio: 2.5 }] }).recalc();
  assert.equal(f.partidas[0].importe, 2.68);
  assert.equal(f.partidas[1].importe, -2.5);
  assert.equal(f.total, 0.18);
});

test('canDo(cancelar) según estado', () => {
  const f = new Factura(vm.documento.output);
  f.estado = 1;
  assert.equal(f.canDo('cancelar'), true);
  f.estado = 2;
  assert.equal(f.canDo('cancelar'), true);
  f.estado = 3;
  assert.equal(f.canDo('cancelar'), false);
  assert.equal(f.canDo('read'), true);
  assert.equal(f.canDo('noexiste'), false);
  assert.equal(new NotaCredito(vm.documento.output).canDo('cancelar'), false); // quitada con none
});

test('blank, fixed, protegidos y toJSON', () => {
  const b = Factura.blank();
  assert.equal(b.documento, 4);
  assert.deepEqual(b.partidas, []);
  assert.equal(b.cliente, null);
  assert.ok(Factura.protectedFields.includes('folio'));
  assert.ok(b.protectedFields.includes('total'));
  const c = new Cliente({ codigo: 'C9', activo: true, extra: 'x' });
  const j = c.toJSON();
  assert.equal(j.activo, 1);
  assert.equal('extra' in j, false);
});
