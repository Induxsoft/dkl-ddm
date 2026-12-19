#!/bin/bash
# preparar.sh — deja una base MySQL de prueba vacía con el modelo de pruebas instalado.
# Uso: preparar.sh <carpeta-lab> <base>
#   <carpeta-lab>: carpeta con connections.xml (grupo "ddmelem", conexión "lab", base <base>) y adapters.xml.
#   Requiere: /etc/estirpe2/mysql-root.cnf (root de MySQL del laboratorio) y una raíz V12 con install-model.dkl en Devkron 2.
# La base es SOLO de prueba en el MySQL local: se borra y se crea de nuevo.
set -euo pipefail
LAB=${1:?carpeta del laboratorio}
BASE=${2:-ddmelem}
V12ROOT=${V12ROOT:-/srv/v12lab/dkrpgl}
AQUI=$(cd "$(dirname "$0")" && pwd)
case "$BASE" in ddmelem*) ;; *) echo "solo bases ddmelem*"; exit 2;; esac
sudo mysql --defaults-extra-file=/etc/estirpe2/mysql-root.cnf -e "DROP DATABASE IF EXISTS \`$BASE\`; CREATE DATABASE \`$BASE\`;"
cd "$LAB"
for f in ddm.dkh element.dkh induxsoft.abstracts.ddm; do ln -sf "$AQUI/../../src/$f" .; done
ln -sf "$AQUI/modelo/ventas.ddm" ventas.ddm
"$V12ROOT/dkl" "$V12ROOT/install-model.dkl" db=lab@ddmelem model=ventas.ddm -hide-log 2>&1 | tail -1
