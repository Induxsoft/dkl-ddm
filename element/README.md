# ddm-element — motor del DDM extendido (`element` / `document`)

Extensión `element` de DDM, parte de `Induxsoft/dkl-ddm` desde el 2026-12-19 (D80). El código está en `../src/` (se instala junto con DDM en la raíz de Devkron); aquí quedan la especificación, el ejemplo y las pruebas. Motores: MySQL, SQL Server, PostgreSQL y Firebird 4+. La fuente de verdad del dialecto es [`ESPEC.md`](ESPEC.md).

El motor deja la plomería declarada en el `.ddm`: forma del documento JSON, referencias por clave, colecciones, folios, importes y totales (`compute`), cambios de estado (`operation … when … { set … }`), validaciones (`require`, `check`) y concurrencia (`sys_recver`). Los ganchos DKL (`pre`, `init`, `pos`, `ext`) quedan solo para lógica de negocio real.

## Contenido

| Ruta | Qué es |
|---|---|
| `../src/element.dkh` | Dialecto (`#def`/`#pattern`). Se incluye en el `.ddm` después de `ddm.dkh`. |
| `../src/ddm.dkh`, `src/induxsoft.abstracts.ddm` | Copias del DDM de entidades de la raíz V12 (para apps independientes). |
| `../src/ddm-element.dkh` | Incluye todo el motor (un solo `#include`). |
| `../src/element.loader.dkh` | Cargador: `.ddm` → forma canónica (herencia, validación, caché). |
| `../src/element.expr.dkh` | Mini lenguaje de expresiones de `compute`, `virtual`, `set`, `check`. |
| `../src/element.query.dkh` | Capa de consultas independiente del motor de base (MySQL, SQL Server, PostgreSQL y Firebird). |
| `../src/element.engine.dkh` | Operaciones: `create`, `read`, `update`, `delete`, `list`, `blank`, `save` y propias. |
| `../src/element.api.dkh` | Endpoint REST automático (CRUD-L) para cualquier elemento. |
| `../src/element.sample.dkh` | `viewmodel` de ejemplo para Websencia 2 (modo diseño). |
| `../src/element.js.dkh` | Clase JS por elemento (forma, protegidos, `canDo`, `recalc`). |
| `../src/element.v12.dkh` | Adaptador V12: conexión de la sesión, privilegios por `action`, usuario, variables, autocódigo, dueños (`@elem_owners`) y eventos `pre_/pos_/ext_` de la acción (ESPEC §12.6). |
| `../src/element.crudl.dkh` | Enlace CRUD-L de V12: rutas `/!/<paquete>/<entidad>/`, formularios planos, `f.<campo>__op`, `buscar-<elemento>`, `client.js`, códigos → HTTP (ESPEC §12.5). |
| `../src/element.v12.entry.dkh` | Punto de entrada CRUD-L de V12 completo: el paquete solo fija `@base_path` y `@elem_models`. |
| `../src/element.client.dkh` | Descripción del elemento para el cliente (`elem.client_meta`). |
| `../src/element.client.js` | Cliente declarativo: recálculo en vivo, `default`, compuertas `when`, `confirm` (atributos `data-el-*`, ESPEC §14.2). |
| `../src/element.xml.dkh` | Conversión del JSON de `read`, `list`, informe, tablero e indicador al XML de vocabulario cerrado (ESPEC-report-dashboard §6). |
| `../src/element.validar.dkl` | Validador determinista (archivo, línea, código), también de informes y tableros. |
| `herramientas/migrar-vistas.py` | Migra `report`/`dashboard` de dentro de `element` (hasta 1.2) a la sintaxis de 1.3. |
| `ejemplo-app/` | App DKL independiente que expone elementos por REST (probada bajo FastCGI). |
| `pruebas/v12/` | Prueba del adaptador dentro de una raíz V12 (`correr-v12.sh`), con un oyente real. |
| `pruebas/` | Modelo de prueba, pruebas contra MySQL, endpoint, validador y generadores (`correr.sh`). |
| `notas/contrato.md` | Contrato interno del primer día (lo vigente está en `ESPEC.md`). |

## Informes y tableros (desde 1.3.0)

`report` y `dashboard` son modelos de vista al nivel de `model`, fuera de `element` (D107, D108): un informe se declara `of element` o `of entity`, con parámetros (`param` de rango, de fecha o de igualdad), y un tablero compone informes con un periodo común e indicadores por expresión (`kpi "Cobrado vs. mes anterior" = "total(cobros.cobrado) / total(cobros.cobrado[prev(periodo)]) - 1"`). `elem.dashboard` responde el plan sin ejecutar nada; cada ejecución se pide aparte (`elem.report`) y cada indicador con `elem.kpi`. Especificación e implementación: [`ESPEC-report-dashboard.md`](ESPEC-report-dashboard.md). Para migrar un `.ddm` de 1.2: `python3 herramientas/migrar-vistas.py archivo.ddm [--prefijo P] [--escribir]` y revisar el resultado con el validador.

Cuando `measure` y `group` no alcanzan (un saldo a una fecha, una unión de movimientos), `report "x" from sql "SELECT …"` (1.4, D113): consulta de solo lectura con parámetros enlazados y variantes por motor ([ESPEC-report-dashboard §3.7](ESPEC-report-dashboard.md)).

Desde 1.8, un informe une solo las referencias que usa y acepta un corte pedido (`cfg.report_limit`): corta en el SQL y trae siempre los totales y la cuenta de todo, con `truncated` y `rows_total` ([ESPEC-report-dashboard §3.9](ESPEC-report-dashboard.md)).

## Reglas sin ganchos (desde 1.4.0)

| Se quiere | Se declara | ESPEC |
|---|---|---|
| No borrar si … | `operation "delete" { check "activo = 0" message "…" }` | §3.14 |
| Validar cada renglón | `check` dentro de `collection` | §3.14.1 |
| Fijar un campo después del alta o en ciertos estados | `protected "x" on update`, `protected "x" when "estado" in (2, 3)` | §3.20 |
| Que una operación solo acepte unos campos | `only "notas"` | §3.20 |
| Folio que se puede dictar, o con máscara | `folio "f" optional`, `folio "f" mask "PED-\|0000"` | §3.13 |
| Solo consulta | `element "x" of "t" readonly` | §3.18 |
| Ver solo una parte de la tabla | `where "…"`, `fixed "tipo" in (1, 2)` | §3.23 |
| Cada quien lo suyo | `own "ivendedor"` + `cfg.owners` | §3.21 |
| Archivos | `attachment "foto" accept ".png" max 2` + `cfg.attachment_dir` | §3.22 |
| Texto JSON | `@"opciones" json` | §3.19 |
| Sellos y textos | `set "autorizo" = "user()"`, `concat(…)`, `previous.total`, `input.motivo` | §4.4.1 |

El motor no sabe de V12 ni de ningún sistema: usuario, variables, máscaras, dueños, eventos y almacén de archivos son funciones de la configuración (`cfg`, ESPEC §8.6). Las de V12 vienen en `element.v12.dkh` (ESPEC §12.6).

## Bases ajenas (desde 1.1.0)

`element` trabaja también sobre bases que no siguen los patrones de Induxsoft (sin `sys_`): modelo `external` con su política (`control add`, `control none` o `readonly`), `map` de los campos de control a columnas existentes, generación de la llave (`auto`, `by sequence`, `by input`, `by max`) y baja lógica con valor (`when`). install-model y dbgen no reciben nunca un modelo externo. La ingeniería inversa lo produce con `dbgen db=<qn> out=<f.ddm> external=add|none|readonly`, y `element.control.dkl` propone (y con `aplicar=1` aplica) las columnas de control que falten, con su reversa. Especificación e implementación: [`ESPEC-externo.md`](ESPEC-externo.md).

## Validar un modelo (antes de instalar)

Desde la carpeta del `.ddm` (donde sus `#include "ddm.dkh"` y `"element.dkh"` se resuelven):

```text
/opt/devkron2/dkl element.validar.dkl modelo=entidades.ddm,elementos.ddm [codigo=procesos.dkl,otro.dkh] [formato=json]
```

Salida de texto (`archivo:línea: E<código> [Elemento] mensaje`) o JSON (`{"ok", "elements", "errors":[{file,line,element,code,message}], "warnings":[…]}`); sale con código 1 si hay errores. Con `codigo=` comprueba que existan las funciones de los ganchos (130). Avisa (131) de cada elemento que usa ganchos.

## Usarlo en un paquete V12

**Con CRUD-L (lo recomendado, probado en un sitio V12 de laboratorio con `ventas2`):** con `dkl-ddm` instalado en la raíz de Devkron (ya no hace falta la copia `_elem/` en el paquete; si existe, sus `.js` tienen preferencia), el `entry-point.dkl` solo declara `@base_path`, `@elem_models` e incluye `element.v12.entry.dkh`, y cada `.ddm` de elementos incluye `ddm.dkh` y `element.dkh` (se resuelven en la raíz), y el `controller.dk` de cada entidad es `do elem.crudl.bind("<elemento>")` (ESPEC §12.5). Las vistas `.jsnwm` (`<elemento>$lista`, `<elemento>$documento`) cargan `?_view=client.js` y usan atributos `data-el-*` (ESPEC §14.2). Ejemplo completo: `pruebas/ventas2/` del repo `medida` (privado), con su prueba con navegador.

**Con un endpoint REST propio** (`elem.api.handle`):

1. Instala `dkl-ddm` en la raíz de Devkron (los `#include` de la extensión se resuelven ahí).
2. Entidades y elementos en archivos separados: el instalador de V12 (`install-model`) solo conoce `ddm.dkh`, así que las entidades siguen en `_install/ddm/<paquete>.ddm` y los elementos van en otro `.ddm` que incluye `ddm.dkh` y `element.dkh`. El motor carga los dos (`"modelos"` es una lista separada por comas). Las entidades de V12 de las que dependa el elemento (p. ej. `cliente`, `producto`) deben estar en alguno de los archivos cargados (o en un `.ddm` de V12 que se agregue a la lista).
3. En el programa que atiende la ruta (por ejemplo un `api.dkl` del paquete, enrutado desde `routes.json`):

```dkl
#include "functions.dkh"
#include "serialize.dkh"
#include "dbr.dkh"
#include "ddm-element.dkh"
#include "element.v12.dkh"
#include "procesos.dkl"          // funciones de los ganchos (solo lógica de negocio)

ref cfg = elem.v12.config(entidades + "," + elementos, "")   // conexión de la sesión V12
cfg<"elements">: "venta,cliente,producto"                      // lo que se expone
do elem.api.handle(cfg)
```

`elem.v12.config` toma la conexión de `@http_context/session/idp/database` y autoriza cada operación con su `action "ID"` mediante `dbr.apps.action.grant` (requiere `dbr.apps.dkl` y `dbr.security.dkl`). La autorización se probó dentro de V12 con el enlace CRUD-L (usuario sin V211 → 403/204 en el alta).

Llamarlo desde DKL sin HTTP: `ref res = elem.run(cfg, "venta", "create", params, input)` → `{"ok":1,"data":…,"warnings":[…]}` o `{"ok":0,"error":{"code","message"}}`.

## Usarlo en una app DKL independiente

Ver `ejemplo-app/`. El sitio (`web/<host>/`) lleva:

```text
api.dkl                   programa del endpoint (incluye ddm-element/ddm-element.dkh y procesos.dkl)
procesos.dkl              funciones de los ganchos
ddm-element/              copia de src/*.dkh
modelo/ventas.ddm         modelo (con ddm.dkh, element.dkh e induxsoft.abstracts.ddm junto a él)
_protected/routes.map     /api/{element} > /api.dkl
                          /api/{element}/{id} > /api.dkl
                          /api/{element}/{id}/{op} > /api.dkl
```

y la conexión en el `connections.xml` de la raíz de Devkron (el ejemplo usa `lab@ddmelem`). Las tablas se crean con `install-model` de una raíz V12 en Devkron 2 (`dkl install-model.dkl db=<qn> model=<entidades>.ddm`); el `.ddm` puede contener también los elementos: `install-model` los ignora.

Rutas: `GET /api/E` (list: `?f.campo=valor&sort=-campo&page=&size=&fields=a,b.c` o `?filter=<json>&order=<json>`), `GET /api/E/blank`, `GET /api/E/sample` (viewmodel), `GET /api/E/key?campo=valor`, `GET /api/E/{id}`, `POST /api/E` (create), `PUT /api/E` (save por clave), `PUT /api/E/{id}` (update; exige `sys_recver`), `DELETE /api/E/{id}`, `POST /api/E/{id}/{op}` (operación propia; `-` como id para un borrador `nowrite`). Códigos HTTP: 404 (201, 202, 205), 409 (203, 206, 212), 403 (204), 422 (207, 208, 210, 211, 217, 220, 222), 400 (209, 302, 303).

Cuidado bajo FastCGI: el servicio guarda en caché los `.dkh` incluidos; tras cambiar el motor, reiniciar el proceso de Devkron.

## Correr las pruebas

En los cuatro motores: `GRUPO=<grupo> pruebas/motores/correr-motores.sh <carpeta-lab> [MY_SQL] [POSTGRE_SQL] [FB_SQL] [SQL_SERVER]` (conexiones `my|pg|fb|ms@<grupo>`; BORRA y crea las tablas del modelo en esas bases con el DDL de `dkl-ddm/src/dbgen.dkl`; salidas en `pruebas/salidas/<prueba>-<motor>.txt`).


Requisitos: Devkron 2 en `/opt/devkron2`, una raíz V12 en Devkron 2 con `install-model.dkl` (por omisión `/srv/v12lab/dkrpgl`, variable `V12ROOT`), el root de MySQL del laboratorio en `/etc/estirpe2/mysql-root.cnf`, y una carpeta de laboratorio con:

- `connections.xml` con el grupo `ddmelem`, conexión `lab`, hacia una base `ddmelem` (usuario propio con permisos solo sobre `ddmelem`; no se versiona);
- un enlace a `/opt/devkron2/adapters.xml`.

```text
pruebas/correr.sh <carpeta-lab>
```

Borra y crea la base `ddmelem` (solo acepta bases `ddmelem*`), instala el modelo y corre: validador (modelo correcto y modelo con 10 errores), motor contra MySQL (`pruebas.dkl`, 250 casos; `pruebas14.dkl`, 279 casos de lo nuevo de 1.4), endpoint simulado (`api.dkl`, 29 casos), generadores (`generadores.dkl`, 42 casos) y en node la clase JS y el cliente declarativo (`js.test.mjs`, `js14.test.mjs`, `client.test.mjs`: 15 casos).
