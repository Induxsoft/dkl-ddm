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
# 1.5: folio sin índice único (132, aviso 144 en externa), compute que usa un valor aún no calculado (133) y líneas
# exactas (repetidos en la segunda aparición, errores de entidad en su línea)
lin() { (cd "$AQUI/modelo" && "$DKL" ../../../src/element.validar.dkl modelo=$1 formato=json -hide-log | head -1 | python3 -c 'import json,sys; d=json.load(sys.stdin); print(" ".join("%s:%s" % (x["line"], x["code"]) for x in d["errors"]+d["warnings"] if x["code"] != 143))'); }
esp="52:132 58:132 63:132 83:133 88:133 100:133 68:144"
r=$(lin errores-15.ddm)
if [ "$r" = "$esp" ]; then echo "OK     1.5: folio sin índice y orden de compute ($r)"; else echo "FALLA  1.5: se esperaba '$esp' y hubo '$r'"; fallas=$((fallas+1)); fi
r=$(lin errores-entidad.ddm)
if [ "$r" = "14:103" ]; then echo "OK     1.5: error de entidad en su línea (14)"; else echo "FALLA  1.5: error de entidad: se esperaba 14:103 y hubo '$r'"; fallas=$((fallas+1)); fi
r=$(lin errores-vistas.ddm | tr ' ' '\n' | grep ':118$' | tr '\n' ' ')
if [ "$r" = "47:118 " ]; then echo "OK     1.5: informe repetido en su segunda aparición (47)"; else echo "FALLA  1.5: informe repetido: hubo '$r'"; fallas=$((fallas+1)); fi
r=$(lin errores.ddm | tr ' ' '\n' | grep -E ':(110|121)$' | tr '\n' ' ')
if [ "$r" = "42:110 52:121 57:121 " ]; then echo "OK     1.5: clave y expresiones en su línea"; else echo "FALLA  1.5: líneas de errores.ddm: hubo '$r'"; fallas=$((fallas+1)); fi
echo "== 2a. modelos repetidos por #include (1.6)"
for f in ddm.dkh element.dkh induxsoft.abstracts.ddm; do ln -sf ../../../src/$f "$AQUI/modelo/$f"; done
x=$(cd "$AQUI/modelo" && "$DKL" ../incluir.dkl -hide-log 2>&1); echo "$x" | grep -v '^$'
echo "$x" | grep -q "Fallan: 0" || fallas=$((fallas+1))
r=$(lin incluir/combinado.ddm)
if [ "$r" = "" ]; then echo "OK     1.6: el validador acepta lo repetido por #include"; else echo "FALLA  1.6: incluir/combinado.ddm: hubo '$r'"; fallas=$((fallas+1)); fi
echo "== 2a'. title y note de un element (1.6.1)"
x=$(cd "$AQUI/modelo" && "$DKL" ../titulo.dkl -hide-log 2>&1); echo "$x" | grep -v '^$'
echo "$x" | grep -q "Pasan: 5  Fallan: 0" || fallas=$((fallas+1))
r=$(lin titulo.ddm)
if [ "$r" = "" ]; then echo "OK     1.6.1: el validador acepta title y note en un element"; else echo "FALLA  1.6.1: titulo.ddm: hubo '$r'"; fallas=$((fallas+1)); fi
echo "== 2a''. lookup y column en param (1.9)"
r=$(lin v19.ddm)
if [ "$r" = "" ]; then echo "OK     1.9: el validador acepta lookup y column"; else echo "FALLA  1.9: v19.ddm: hubo '$r'"; fallas=$((fallas+1)); fi
for f in column-sin-lookup lookup-en-range lookup-en-date; do
	for g in ddm.dkh element.dkh induxsoft.abstracts.ddm; do ln -sf ../../../../src/$g "$AQUI/modelo/errores19/$g"; done
	r=$(lin errores19/$f.ddm)
	if [ "$r" = "12:124" ]; then echo "OK     1.9: $f es 124 en su línea"; else echo "FALLA  1.9: $f: se esperaba 12:124 y hubo '$r'"; fallas=$((fallas+1)); fi
	rm -f "$AQUI/modelo/errores19/ddm.dkh" "$AQUI/modelo/errores19/element.dkh" "$AQUI/modelo/errores19/induxsoft.abstracts.ddm"
done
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
