#!/bin/bash
# correr.sh — corre todas las pruebas de ddm-element en el laboratorio local.
# SIN_BD=1 omite los pasos 3 y 4 (los cubre motores/correr-motores.sh en los cuatro motores).
# Uso: correr.sh <carpeta-lab>   (carpeta con connections.xml del grupo ddmelem y adapters.xml; ver README.md)
set -uo pipefail
LAB=${1:?carpeta del laboratorio}
AQUI=$(cd "$(dirname "$0")" && pwd)
DKL=${DKL:-/opt/devkron2/dkl}
fallas=0
echo "== 1. validador: modelo de pruebas (0 errores esperados)"
(cd "$AQUI/modelo" && "$DKL" ../../../src/element.validar.dkl modelo=ventas.ddm -hide-log) || fallas=$((fallas+1))
echo "== 2. validador: modelo con errores (10 + 5 errores esperados)"
n=$(cd "$AQUI/modelo" && "$DKL" ../../../src/element.validar.dkl modelo=errores.ddm codigo=../ganchos-prueba.dkl formato=json -hide-log | head -1 | python3 -c 'import json,sys; print(len(json.load(sys.stdin)["errors"]))')
if [ "$n" = "10" ]; then echo "OK     10 errores reportados"; else echo "FALLA  se esperaban 10 errores y hubo $n"; fallas=$((fallas+1)); fi
m=$(cd "$AQUI/modelo" && "$DKL" ../../../src/element.validar.dkl modelo=errores-operaciones.ddm formato=json -hide-log | head -1 | python3 -c 'import json,sys; print(len(json.load(sys.stdin)["errors"]))')
if [ "$m" = "5" ]; then echo "OK     5 errores de operaciones y bloques"; else echo "FALLA  se esperaban 5 errores y hubo $m"; fallas=$((fallas+1)); fi
k=$(cd "$AQUI/modelo" && "$DKL" ../../../src/element.validar.dkl modelo=errores-perspectiva.ddm formato=json -hide-log | head -1 | python3 -c 'import json,sys; e=json.load(sys.stdin)["errors"]; print(len(e), sorted(set(x["code"] for x in e)))')
if [ "$k" = "8 [104, 112, 113]" ]; then echo "OK     8 errores de expose/hide (104, 112, 113)"; else echo "FALLA  expose/hide: se esperaban 8 errores (104, 112, 113) y hubo $k"; fallas=$((fallas+1)); fi
v=$(cd "$AQUI/modelo" && "$DKL" ../../../src/element.validar.dkl modelo=errores-vistas.ddm formato=json -hide-log | head -1 | python3 -c 'import json,sys; e=json.load(sys.stdin)["errors"]; print(len(e), sorted(set(x["code"] for x in e)))')
if [ "$v" = "12 [104, 111, 118, 124, 125]" ]; then echo "OK     12 errores de informes y tableros (104, 111, 118, 124, 125)"; else echo "FALLA  informes y tableros: se esperaban 12 errores (104, 111, 118, 124, 125) y hubo $v"; fallas=$((fallas+1)); fi
echo "== 2b. conversión JSON a XML (element.xml.dkh)"
x=$(cd "$AQUI/xml" && mkdir -p out && DEVKRON_CULTURE=es-MX "$DKL" prueba-xml.dkl -hide-log 2>&1 | grep "^Pasan:" || echo "sin resumen (error)")
echo "   $x"
echo "$x" | grep -q "Fallan: 0" || fallas=$((fallas+1))
if [ "${SIN_BD:-0}" = "0" ]; then
echo "== 3. motor contra MySQL"
"$AQUI/preparar.sh" "$LAB" ddmelem >/dev/null
salida=$(cd "$LAB" && "$DKL" "$AQUI/pruebas.dkl" db=lab@ddmelem model=ventas.ddm -hide-log 2>&1)
echo "$salida" | grep -v "^OK"
echo "$salida" | grep -q "Fallan: 0" || fallas=$((fallas+1))
echo "== 4. endpoint REST (simulado en consola, sobre los datos del paso 3)"
salida=$(cd "$LAB" && "$DKL" "$AQUI/api.dkl" db=lab@ddmelem model=ventas.ddm -hide-log 2>&1)
echo "$salida" | grep -v "^OK"
echo "$salida" | grep -q "Fallan: 0" || fallas=$((fallas+1))
fi
echo "== 5. generadores (viewmodel y JS)"
for f in ddm.dkh element.dkh induxsoft.abstracts.ddm; do ln -sf ../../../src/$f "$AQUI/modelo/$f"; done
(cd "$AQUI/modelo" && "$DKL" ../generadores.dkl model=ventas.ddm -hide-log | tail -1) || fallas=$((fallas+1))
if command -v node >/dev/null; then (cd "$AQUI" && node --check salidas/modelo.js && node --test js.test.mjs client.test.mjs js14.test.mjs 2>&1 | grep -E "^# (pass|fail)") || fallas=$((fallas+1)); fi
echo "== resultado: $fallas grupo(s) con fallas"
exit $fallas
