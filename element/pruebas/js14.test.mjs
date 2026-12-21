// Módulo JS generado de modelo/v14.ddm (lo escribe pruebas14.dkl en salidas/modelo14.mjs): expresiones de la 1.4 en el navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { V14Doc, V14Consulta } from './salidas/modelo14.mjs';

test('agregados con expresión y condición, concat y rutas', () => {
  const d = new V14Doc({ serie: 'A', numero: 7, cliente: { nombre: 'Uno' }, partidas: [{ cantidad: 2, precio: 100, exento: null }, { cantidad: '1', precio: '50.5', exento: 1 }] }).recalc();
  assert.equal(d.total, 250.5);
  assert.equal(d.impuestos, 32);
  assert.equal(d.mayor, 200);
  assert.equal(d.titulo, 'A-000007 Uno');
});

test('lo que solo calcula el servidor queda anotado', () => {
  assert.ok(V14Doc.schema.untranslated.includes('vencido'));
  assert.ok(V14Doc.schema.untranslated.includes('partidas.cambio'));
});

test('when con null y readonly', () => {
  assert.equal(new V14Doc({ estado: null }).canDo('autorizar'), true);
  assert.equal(new V14Doc({ estado: 3 }).canDo('autorizar'), false);
  assert.equal(new V14Consulta().canDo('update'), false);
});
