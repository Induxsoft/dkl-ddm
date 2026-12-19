#!/bin/bash
# correr-externo.sh — pruebas de bases ajenas (ESPEC-externo.md) en cada motor y con las tres políticas.
# Uso: correr-externo.sh <carpeta-lab> <cargar.sh> [MY_SQL] [POSTGRE_SQL] [FB_SQL] [SQL_SERVER]
#   <carpeta-lab>: connections.xml con my|pg|fb|ms@ajena (bases SOLO de prueba) y adapters.xml.
#   <cargar.sh>:   guion que BORRA y recrea la base de muestra «ajena» de un motor (my|pg|fb|ms).
# Por motor y política: recrea la base, hace la ingeniería inversa externa (dbgen external=…), crea la tabla
# propia nota_cliente (dbgen fmt=…), y corre externo.dkl. Con «add» corre antes element.control.dkl aplicar=1.
set -uo pipefail
LAB=$(cd "${1:?carpeta del laboratorio}" && pwd); shift
CARGAR=$(readlink -f "${1:?cargar.sh}"); shift
AQUI=$(cd "$(dirname "$0")" && pwd)
SRC=$(cd "$AQUI/../../../src" && pwd)
MOT=$(cd "$AQUI/../motores" && pwd)
DKL=${DKL:-/opt/devkron2/dkl}
MOTORES=${*:-MY_SQL POSTGRE_SQL FB_SQL SQL_SERVER}
SAL="$AQUI/../salidas"; mkdir -p "$SAL"
RUN=$(mktemp -d /tmp/elem-externo.XXXXXX)
trap 'rm -rf "$RUN"' EXIT
ln -s "$LAB/connections.xml" "$RUN/connections.xml"
ln -s "$LAB/adapters.xml" "$RUN/adapters.xml"
cp "$SRC"/*.dkl "$SRC"/*.dkh "$SRC"/*.ddm "$RUN/"
cp "$AQUI"/*.ddm "$AQUI/externo.dkl" "$RUN/"
fallas=0
for E in $MOTORES; do
	case $E in
		MY_SQL) FMT=mysql; M=my;;
		POSTGRE_SQL) FMT=postgresql; M=pg;;
		FB_SQL) FMT=firebird; M=fb;;
		SQL_SERVER) FMT=sqlserver; M=ms;;
		*) echo "motor desconocido: $E"; exit 2;;
	esac
	QN=$M@ajena
	(cd "$RUN" && "$DKL" dbgen.dkl src=propio.ddm out="$RUN/propio-$FMT.sql" fmt=$FMT -hide-log >/dev/null 2>&1)
	python3 "$MOT/ddl2json.py" $FMT "$RUN/propio-$FMT.sql" "$RUN/propio-$FMT.json" >/dev/null
	for POL in none readonly add; do
		echo "== $E ($QN) política $POL"
		"$CARGAR" $M >/dev/null 2>&1 || { echo "FALLA  recrear la base ($M)"; fallas=$((fallas+1)); continue; }
		(cd "$RUN" && "$DKL" "$MOT/ejecutar.dkl" db=$QN sql="$RUN/propio-$FMT.json" -hide-log >/dev/null) || { echo "FALLA  tabla propia"; fallas=$((fallas+1)); continue; }
		X="$RUN/ext-$M-$POL.ddm"
		P=$POL; [ $POL = readonly ] && P=readonly
		(cd "$RUN" && "$DKL" dbgen.dkl db=$QN out="$X" external=$P -hide-log >/dev/null 2>&1)
		grep -q 'external' "$X" || { echo "FALLA  ingeniería inversa externa"; fallas=$((fallas+1)); continue; }
		if [ $POL != add ]; then
			# lo que haría la consolidación (Vika): fechas, baja lógica, clave de negocio y usuario
			sed -i -e 's/^\(\t\tmap "sys_pk" = "id_cliente".*\)$/\1\n\t\tmap "sys_recver" = "fecha_mod"\n\t\tmap "sys_timestamp" = "fecha_mod"\n\t\tmap "sys_dtcreated" = "fecha_alta"\n\t\tmap "sys_deleted" = "estatus" when "B"\n\t\tmap "sys_guid" = "rfc"/' \
			       -e 's/^\(\t\tmap "sys_pk" = "id" .*\)$/\1\n\t\tmap "sys_user" = "usuario"/' "$X"
		else
			(cd "$RUN" && "$DKL" element.control.dkl db=$QN model="$X" -hide-log) > "$SAL/control-$E.json" 2>&1
			(cd "$RUN" && "$DKL" element.control.dkl db=$QN model="$X" aplicar=1 -hide-log) > "$RUN/control-aplicar.json" 2>&1
			grep -q '"aplicado":1' "$RUN/control-aplicar.json" || { echo "FALLA  element.control aplicar"; cat "$RUN/control-aplicar.json"; fallas=$((fallas+1)); continue; }
			# «Volver a leer la base»: el modelo externo ahora trae las columnas agregadas
			(cd "$RUN" && "$DKL" dbgen.dkl db=$QN out="$X" external=$P -hide-log >/dev/null 2>&1)
			# la segunda lectura ya no propone nada
			(cd "$RUN" && "$DKL" element.control.dkl db=$QN model="$X" -hide-log) > "$RUN/control-2.json" 2>&1
			grep -q '"script":\[\]' "$RUN/control-2.json" && echo "OK     element.control: tras aplicar, no queda nada por agregar" || { echo "FALLA  element.control propone de nuevo"; fallas=$((fallas+1)); }
		fi
		cp "$X" "$SAL/externo-$M-$POL.ddm"
		(cd "$RUN" && "$DKL" externo.dkl db=$QN politica=$POL modelo="$(basename "$X")" engine=$E -hide-log) > "$SAL/externo-$E-$POL.txt" 2>&1
		grep -v "^OK" "$SAL/externo-$E-$POL.txt" | grep -v "^== \|^motor: \|^$"
		grep -q "Fallan: 0" "$SAL/externo-$E-$POL.txt" || fallas=$((fallas+1))
	done
	# validador: una tabla propia con ref: hacia una externa es error 141
	(cd "$RUN" && "$DKL" element.validar.dkl modelo="ext-$M-none.ddm,propio-con-fk.ddm" -hide-log) > "$RUN/val.txt" 2>&1
	grep -q "E141" "$RUN/val.txt" && echo "OK     validador: E141 llave foránea de tabla propia a externa" || { echo "FALLA  validador 141"; cat "$RUN/val.txt"; fallas=$((fallas+1)); }
	(cd "$RUN" && "$DKL" element.validar.dkl modelo="ext-$M-none.ddm,propio.ddm,elementos.ddm" -hide-log) > "$RUN/val2.txt" 2>&1
	grep -q " 0 error(es)" "$RUN/val2.txt" && echo "OK     validador: modelo externo + propio + elementos sin errores" || { echo "AVISO  validador:"; head -5 "$RUN/val2.txt"; }
done
echo "== resultado: $fallas falla(s)"
exit $fallas
