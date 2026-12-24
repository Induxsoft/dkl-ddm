#!/bin/bash
# correr-motores.sh — corre las pruebas del motor element (pruebas.dkl y api.dkl) en cada motor de base de datos.
# Uso: correr-motores.sh <carpeta-lab> [MY_SQL] [POSTGRE_SQL] [FB_SQL] [SQL_SERVER]   (sin motores: los cuatro)
#   <carpeta-lab>: carpeta con connections.xml (conexiones my@ddmlab, pg@ddmlab, fb@ddmlab, ms@ddmlab hacia bases
#                  SOLO de prueba) y adapters.xml. No se escribe nada en ella.
#   GRUPO:         grupo de las conexiones (ddmlab por omisión; en este laboratorio, elemlab).
#   DKLDDM_SRC:    carpeta src de dkl-ddm (dbgen.dkl con fmt=mysql|postgresql|firebird|sqlserver).
# Por motor: genera el DDL del modelo con dbgen, BORRA las tablas del modelo en la base de la conexión y las crea,
# y corre pruebas.dkl y api.dkl con engine=<motor>. Salidas en pruebas/salidas/<prueba>-<motor>.txt
set -uo pipefail
LAB=$(cd "${1:?carpeta del laboratorio}" && pwd); shift
AQUI=$(cd "$(dirname "$0")" && pwd)
PR=$(cd "$AQUI/.." && pwd)
SRC=$(cd "$PR/../../src" && pwd)
DKL=${DKL:-/opt/devkron2/dkl}
DKLDDM_SRC=${DKLDDM_SRC:-$PR/../../src}
GRUPO=${GRUPO:-ddmlab}
MOTORES=${*:-MY_SQL POSTGRE_SQL FB_SQL SQL_SERVER}
SAL="$PR/salidas"; mkdir -p "$SAL"
RUN=$(mktemp -d /tmp/elem-motores.XXXXXX)
trap 'rm -rf "$RUN"' EXIT
# carpeta de ejecución: conexiones del laboratorio + modelo con sus inclusiones + copia de dkl-ddm/src (dbgen)
ln -s "$LAB/connections.xml" "$RUN/connections.xml"
if [ -e "$LAB/adapters.xml" ]; then ln -s "$LAB/adapters.xml" "$RUN/adapters.xml"; else ln -s "$(dirname "$DKL")/adapters.xml" "$RUN/adapters.xml"; fi
for f in ddm.dkh element.dkh induxsoft.abstracts.ddm; do ln -s "$SRC/$f" "$RUN/$f"; done
for m in ventas v14 v17 v18 v182 v19; do ln -s "$PR/modelo/$m.ddm" "$RUN/$m.ddm"; done
ln -s "$PR/modelo/errores19" "$RUN/errores19"
mkdir "$RUN/gen"; cp "$DKLDDM_SRC"/*.dkl "$RUN/gen/"
for f in ddm.dkh element.dkh induxsoft.abstracts.ddm; do ln -s "$SRC/$f" "$RUN/gen/$f"; done
for m in ventas v14 v17 v18 v182 v19; do ln -s "$PR/modelo/$m.ddm" "$RUN/gen/$m.ddm"; done
fallas=0
for E in $MOTORES; do
	case $E in
		MY_SQL) FMT=mysql; QN=my@$GRUPO;;
		POSTGRE_SQL) FMT=postgresql; QN=pg@$GRUPO;;
		FB_SQL) FMT=firebird; QN=fb@$GRUPO;;
		SQL_SERVER) FMT=sqlserver; QN=ms@$GRUPO;;
		*) echo "motor desconocido: $E"; exit 2;;
	esac
	echo "== $E ($QN)"
	mal=0
	for m in ventas v14 v17 v18 v182 v19; do
		(cd "$RUN/gen" && "$DKL" dbgen.dkl src=$m.ddm out="$RUN/ddl-$m-$FMT.sql" fmt=$FMT -hide-log >/dev/null 2>&1)
		python3 "$AQUI/ddl2json.py" $FMT "$RUN/ddl-$m-$FMT.sql" "$RUN/ddl-$m-$FMT.json" >/dev/null
		(cd "$RUN" && "$DKL" "$AQUI/ejecutar.dkl" db=$QN sql="$RUN/ddl-$m-$FMT.json" -hide-log) || { echo "FALLA  preparar $E ($m)"; mal=1; }
	done
	[ $mal = 0 ] || { fallas=$((fallas+1)); continue; }
	for P in ${PRUEBAS:-pruebas api pruebas14 pruebas17 pruebas18 pruebas182 pruebas19}; do
		M=ventas; [ $P = pruebas14 ] && M=v14; [ $P = pruebas17 ] && M=v17; [ $P = pruebas18 ] && M=v18; [ $P = pruebas182 ] && M=v182; [ $P = pruebas19 ] && M=v19
		(cd "$RUN" && "$DKL" "$PR/$P.dkl" db=$QN model=$M.ddm engine=$E adj="$RUN/adj-$E" jsout="$SAL/modelo14.mjs" -hide-log) > "$SAL/$P-$E.txt" 2>&1
		grep -v "^OK" "$SAL/$P-$E.txt" | grep -v "^== \|^motor: \|^$"
		r=$(grep -E "^Pasan:" "$SAL/$P-$E.txt" || echo "sin resumen (error)")
		echo "   $P.dkl: $r"
		grep -q "Fallan: 0" "$SAL/$P-$E.txt" || fallas=$((fallas+1))
	done
done
echo "== resultado: $fallas grupo(s) con fallas"
exit $fallas
