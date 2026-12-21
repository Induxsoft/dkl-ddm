#!/bin/bash
# correr-v12.sh — prueba del adaptador element.v12.dkh en una raíz V12 de LABORATORIO.
# Uso: correr-v12.sh <raíz-V12> <raíz con mxcfdi> <connections.xml> <conexión>
#   La base de la conexión es de prueba: se escriben una sesión, un emisor ficticio y un oyente. No usarla en producción.
#   Corre desde una carpeta temporal con enlaces a la raíz V12, a mxcfdi y al src de este repo.
set -uo pipefail
RAIZ=$(cd "${1:?raíz V12}" && pwd); CFDI=$(cd "${2:?raíz con mxcfdi}" && pwd); CNN=$(readlink -f "${3:?connections.xml}"); QN=${4:?conexión}
AQUI=$(cd "$(dirname "$0")" && pwd); SRC=$(cd "$AQUI/../../../src" && pwd)
RUN=$(mktemp -d /tmp/elem-v12.XXXXXX); trap 'rm -rf "$RUN"' EXIT
for f in "$RAIZ"/*; do b=$(basename "$f"); case $b in connections.xml|element.*|ddm-element.dkh|mxcfdi) ;; *) ln -s "$f" "$RUN/$b";; esac; done
ln -s "$CFDI/mxcfdi" "$RUN/mxcfdi"; ln -s "$CNN" "$RUN/connections.xml"
for f in "$SRC"/element.* "$SRC"/ddm-element.dkh "$AQUI"/*.dkl "$AQUI"/*.ddm; do ln -sf "$f" "$RUN/"; done
rm -f "$RUN/ddm.dkh" "$RUN/induxsoft.abstracts.ddm"; ln -s "$SRC/ddm.dkh" "$SRC/induxsoft.abstracts.ddm" "$RUN/"
cd "$RUN" && export DEVKRON_CULTURE=es-MX
"${DKL:-/opt/devkron2/dkl}" crudl-sin-v12.dkl -hide-log 2>&1
"${DKL:-/opt/devkron2/dkl}" adaptador.dkl qn="$QN" modelo=v12lab.ddm oyente=oyente.dkl -hide-log 2>&1
