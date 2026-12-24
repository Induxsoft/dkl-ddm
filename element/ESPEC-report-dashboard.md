# `report` y `dashboard` fuera de `element`: especificación

Decisiones D107 y D108 (Emmanuel, 2026-12-20). Implementada en dkl-ddm 1.3 (detalles de la implementación en §9). `report … from sql` (D113) es de 1.4 (§3.7). `count(distinct …)`, `virtual` en el informe, `having` y la consulta única son de 1.7 (§3.8). Reemplaza §11.5–§11.7 de `ESPEC.md`.

## 1. Principio

- `element` es estructura de negocio: datos, reglas y operaciones. No contiene informes ni tableros.
- `report` y `dashboard` son **modelos de vista**: qué información se extrae, cómo se agrega y cómo se compone. Son estructura, no presentación. Tienen jerarquía propia, al mismo nivel que `entity` y `element`.
- La presentación (pantallas, HTML, formatos de Códice) queda fuera de esta especificación: consume los resultados.

```
model
 ├─ entity      estructura física
 ├─ element     estructura de negocio
 ├─ report      extracción y agregación sobre un elemento o una entidad
 └─ dashboard   composición de informes con un periodo común
```

## 2. Nombres y carga

- Los nombres de informes y tableros son cadenas opacas. El punto (`ventas.top_clientes`) es una convención para evitar choques entre paquetes, no una regla.
- Se resuelven dentro del conjunto que se compiló junto (el `.ddm` y lo que incluye con `#include`).
- Dos informes o dos tableros con el mismo nombre en el mismo conjunto: vale el último (1.6), para poder incluir un `.ddm` por dos caminos. Escritos dos veces, el validador da 118.
- Una referencia a un informe, elemento o entidad inexistente: error al cargar (104).
- Informes y tableros se compilan aparte de la forma canónica de los elementos y se cargan solo cuando se piden. El CRUD no los interpreta.

## 3. `report`

```
report "<nombre>" of element "<elemento>" [title "…"] [action "…"]
report "<nombre>" of entity "<entidad>"   [title "…"] [action "…"]
{
	param "<nombre>" range on "<ruta fecha>" [default "<periodo>"] [title "…"]
	param "<nombre>" date  on "<ruta fecha>" [default "<fecha>"]   [title "…"]
	param "<nombre>" on "<ruta>" [title "…"]                       // igualdad (cliente, sucursal…)
	group "<ruta>" [by day|week|month|year] [title "…"]
	measure "<nombre>" = "<expresión>" [title "…"]
	where "<expresión>"
	having "<expresión sobre medidas>"                             // 1.7: qué grupos salen
	order "<-medida, grupo>"
	limit <n>
	note "<texto>"
}
```

### 3.1 Fuente

| | `of element` | `of entity` |
|---|---|---|
| Rutas | Referencias y alias declarados en el elemento | Columnas con `ref:"entidad"` del DDM, por nombre de columna |
| Reglas que aplica | `fixed`, alcance y borrado lógico del elemento | Solo borrado lógico si la tabla tiene `sys_deleted` |
| Uso | Preferido cuando existe el elemento | Tablas sin elemento: bitácoras, movimientos, bases ajenas |

La entidad no sabe qué renglones son válidos para el negocio: las condiciones van en `where`, y las recetas del corpus de significado dicen cuáles lleva cada cifra.

### 3.2 Parámetros

- Sustituyen a `filter`. Un parámetro es una entrada con tipo: `range` (desde–hasta), `date` (un corte) o valor por igualdad.
- Se usan en `where` y `measure` como `@nombre`; los `range` aplican además su condición sobre la ruta indicada.
- `default` solo aplica cuando el informe se ejecuta solo, sin que nadie le pase el parámetro. Valores: `today`, `week`, `month`, `year`, `last N days` (rango) y `today` (fecha).
- Sin parámetro ni `default`, un `range` no filtra y un `date` vale hoy.

### 3.3 Medidas, grupos y demás

Igual que hoy (`ESPEC.md` §11.5–§11.6): `sum`, `count`, `min`, `max`, `avg` de un campo o de una expresión; `count()` y `count(campo = valor)`; grupos por ruta o por periodo con subtotales por nivel; `order` y `limit`. Los totales se calculan sobre todo lo que pasa los parámetros y las condiciones, sin página ni `limit`. Con `having`, sobre los grupos que salen (§3.8). Desde 1.7, también `count(distinct <ruta>)` y los `virtual` del elemento (§3.8).

### 3.4 Autorización

`action` es opcional y opaca, como en `element`. Sin `action`, no hay nada que revisar. Con `action`, el motor llama a `cfg.authorize`. El informe ya no hereda la autorización de `list` del elemento.

### 3.5 Ejecución y respuesta

`elem.report(cfg, nombre, params)` devuelve, como hoy: `groups`, `measures`, `rows` (con `level`, `keys`, `labels`, medidas y `subtotal`), `totals`, `count` y los parámetros efectivos (`params`).

### 3.6 Forma JSON

Un informe puede llegar también como JSON en tiempo de ejecución (asistente de consultas, informes guardados como dato), con exactamente la misma estructura que la forma `.ddm`. Se valida contra el elemento o la entidad igual que al cargar. Límites configurables de renglones y tiempo.

**Por HTTP (`POST /_report`, 1.5, `dkl-ddm_qa` T018).** Un informe escrito por el cliente no tiene quien le ponga `action`, así que el endpoint lo limita a lo que el cliente ya puede ver por la lista:

- Solo `"of": {"element": "…"}`. `"of": {"entity": "…"}` responde **403** (código 204): leería la tabla sin `own`, `where`, `fixed`, `hide` ni privilegio.
- El elemento debe estar en `cfg.elements` (si la lista no es `""`); si no, **404** (201), como las demás rutas. Si no tiene `list`, **404** (202).
- Si la operación `list` del elemento tiene `action`, el informe la lleva (reemplaza la que mande el cliente) y pasa por `cfg.authorize`: sin privilegio, **403** (204).
- Desde DKL, `elem.report_json(cfg, def, params)` no cambia: acepta `of entity` y no revisa `cfg.elements`, porque la definición la escribe el programa. Los informes declarados en el modelo (`GET /_report/<nombre>`) tampoco cambian.

### 3.7 `report … from sql`: informe sobre una consulta escrita a mano (1.4, D113)

Para lo que `measure` y `group` no expresan (saldos a una fecha, movimientos de varias tablas unidas, funciones de ventana). Es la salida declarada: el informe conserva parámetros, privilegio, límites, caché, tablero, XML y CSV.

```dkl
report "saldo_al_dia" from sql title "Saldo por cuenta" action "VT09"
{
	param "corte" date title "Al día"
	param "cuenta" string title "Cuenta"
	sql mysql "WITH m AS (SELECT icuenta, importe FROM movimiento WHERE fecha < DATE_ADD(@corte, INTERVAL 1 DAY)) SELECT c.codigo AS cuenta, SUM(m.importe) AS saldo FROM m INNER JOIN cuenta c ON c.sys_pk = m.icuenta WHERE (@cuenta IS NULL OR c.codigo = @cuenta) GROUP BY c.codigo ORDER BY c.codigo"
	sql mssql "WITH m AS (SELECT icuenta, importe FROM movimiento WHERE fecha < DATEADD(DAY, 1, @corte)) SELECT c.codigo AS cuenta, SUM(m.importe) AS saldo FROM m INNER JOIN cuenta c ON c.sys_pk = m.icuenta WHERE (@cuenta IS NULL OR c.codigo = @cuenta) GROUP BY c.codigo ORDER BY c.codigo"
	note "Suma de movimientos hasta la fecha de corte"
}
```

- **Consulta:** en la declaración (`from sql "SELECT …"`, para todos los motores) y/o por motor con `sql mysql|mssql|postgresql|firebird "…"`; gana la del motor de la conexión. Sin ninguna que sirva: **223** al ejecutar; sin ninguna declarada: **127** al cargar.
- **Solo lectura.** Una sola sentencia que empiece con `SELECT` o `WITH`. Se rechazan al cargar (**127**): otra sentencia después de `;`, palabras que escriben o administran (`INSERT`, `UPDATE`, `DELETE`, `INTO`, `FOR UPDATE`, `CALL`, `EXEC`, `SET`…), funciones de espera o de archivos, variables del servidor (`@@x`), asignaciones (`:=`) y comentarios ejecutables. Además se ejecuta en una transacción de solo lectura donde el motor lo admite. Lo escrito dentro de una cadena no cuenta.
- **Parámetros:** siempre enlazados, nunca texto. Van sin `on`: `param "p" string|number|date|range`. En la consulta, `@p`; un `range` da `@p_desde` (inicio del día) y `@p_hasta` (23:59:59 del último). Un parámetro sin valor llega nulo (`@p IS NULL OR …`); un `range` sin periodo abarca todas las fechas. `default` como en §3.2. Un `@nombre` no declarado: **127**.
- **Sin `measure`** (lo normal): los renglones salen como los da la consulta. Las columnas numéricas son medidas y se **suman** en `totals`; las demás son las etiquetas del renglón. Una consulta que da **un solo renglón de números** (un saldo) llena solo `totals`. Así `total(saldo_al_dia.saldo)` funciona en un `kpi`.
- **Con `measure`:** la consulta es la fuente; `group` (también por periodo), `measure`, `where` y `order` usan sus columnas por nombre. `group`, `where` u `order` por una medida sin `measure`: **124**.
- **Columnas sin renglones** (con `measure`, o cuando la consulta no da renglones): el motor las lee de un renglón vacío (`LEFT JOIN` de la consulta sobre una tabla de un renglón con `ON 1 = 0`), sin ejecutarla. Una columna que el motor declara no nula (`IFNULL(x,'…')`, `COALESCE` o `CASE` con constantes) llega nulable; en MySQL la consulta va dentro de una subconsulta con `LIMIT 0` para que no se funda con el `LEFT JOIN` (1.8.2; antes, «Failed to enable constraints»).
- **Respuesta:** la del §3.5 con `source: "sql"` y `columns` (`name`, `type`).
- **Lo que no hace:** no aplica alcance, `own`, `fixed` ni borrado lógico (no sabe qué tablas son de qué elemento): la consulta los escribe, y el privilegio es `action`. **Pida siempre `action`** si los datos no son públicos dentro del sistema.
- Un informe recibido como JSON (`elem.report_json`, `POST /_report`) **no** puede ser `from sql`: el SQL solo sale del modelo.
- En CRUD-L aparece en el índice de la entidad de análisis (`elem.crudl.bind_analisis`), porque no tiene elemento.

### 3.8 Lo nuevo de 1.7: `count(distinct)`, `virtual`, `having` y una sola consulta

Forma exacta (la usan las recetas del corpus):

```dkl
element "ventas.partida_neta" of "dventa" readonly
{
	where "ifnull(sys_deleted, 0) = 0 and venta.statusadministrativo = 3"
	@"fk_venta_detalle" as "venta" : "fecha, documento, statusadministrativo, tipocambio, sys_deleted"
	{
		@"icliente" as "cliente" : "codigo, nombre"
	}
	virtual "signo" int = "if(venta.documento = 5, -1, 1)"
	virtual "venta_neta" decimal = "ifnull(venta.tipocambio, 1) * signo * ifnull(precio, 0) * ifnull(cantidad, 0)"
	virtual "tamano" string = "if(cantidad * precio >= 1000, 'grande', 'chico')"
}
report "ventas.por_cliente" of element "ventas.partida_neta"
{
	param "periodo" range on "venta.fecha"
	group "venta.cliente"
	measure "ventas" = "sum(venta_neta)"
	measure "documentos" = "count(distinct venta)"
	measure "partidas" = "count()"
	where "venta_neta <> 0"
	having "ventas >= 1000 and partidas > 1"
	order "-ventas"
}
```

**`count(distinct <ruta>)`** en `measure` (y en `summary`): cuántos valores distintos hay de la ruta (un campo, una referencia como `venta`, o una ruta por referencia como `venta.cliente`) o de una expresión. En `measures` de la respuesta lleva `"fn": "count"` y `"distinct": 1`.

**`virtual` en el informe.** Un `virtual` del primer nivel del elemento (`of element`) se usa por su nombre:
- en `measure` (`sum(venta_neta)`), en `where` (`venta_neta <> 0`) y en `group` (`group "tamano"`: agrupa por la expresión; la llave y la etiqueta son su valor);
- dentro de otro `virtual` (`venta_neta` usa `signo`), a cualquier profundidad.

Se sustituye por su expresión en el SQL: «venta neta» se define una vez y la usan el documento (al leer) y los informes. No es una construcción nueva: es el mismo `virtual` de `ESPEC.md` §4.2.
- **Error al cargar (124)** si el `virtual` que se usa (o uno que este usa) no se traduce a SQL: un agregado de colección (`count(partidas)`), una función sin equivalente (`padleft`, `hours`, `days`, `now`…; las admitidas son las de `where`) o una colección. El mensaje nombra el `virtual` y la función.
- En `group`, además, sin `user()` ni `var()` (124): sus valores van como parámetros y un `GROUP BY` no admite uno distinto al del `SELECT`. Las cadenas de un `virtual` en `group` van como literal en el SQL (son del modelo, no del cliente).
- Los `virtual` de partes y colecciones no se usan en informes.

**`having "<expresión>"`**: qué grupos salen.
- La expresión usa los **nombres de las medidas** del informe, números, cadenas, comparaciones, `and`/`or`/`not` y las funciones de `where`. Un nombre que no es medida: **104**; una función sin equivalente: **124**; sin `group`: **111**; dos `having`: **124**; en un informe `from sql`: **111** (la condición va en la consulta).
- Se aplica a los grupos del **último nivel** (los renglones del informe).
- **Totales y subtotales son los de los grupos que salen**: `totals`, `count` y los subtotales de los niveles de arriba suman solo los renglones que pasan `having`. Un grupo de arriba sin renglones que salgan no aparece. Con `limit`, los totales son los de todos los grupos que pasan `having`, no solo los que caben en el límite (como sin `having`).
- Con `avg` o `count(distinct)` los totales no se pueden sumar de los grupos: se calculan con una subconsulta sobre la llave del grupo (la llave entre las que pasan `having`; la llave nula, si su grupo pasa). Por eso, con más de un `group`, `having` solo admite `sum`, `count`, `min` y `max` (**111** al cargar; si una medida `min`/`max` resulta de fecha, 111 al ejecutar).
- En la forma JSON: `"having": "<expresión>"`.

**Una sola consulta.** Con `group` y medidas `sum`, `count`, `min` y `max` numéricas, sin `limit`, el motor hace solo la consulta de renglones (con su `having`) y suma de ella los totales y los subtotales. Con `avg`, `count(distinct)`, `min`/`max` de una fecha o `limit`, sigue una consulta por nivel. Si los renglones pasan de `report_max_rows`, el informe falla con 217 igual que antes, así que nunca se suma de un resultado cortado. La respuesta es la misma; las sumas de columnas de punto flotante (`double`) pueden diferir de la de SQL en los últimos decimales (orden de la suma) y un entero que salía como `54104478` puede salir como `54104478.0` (mismo valor).

**`where` del elemento sin subconsulta.** Un `where` del elemento con rutas por referencia (`venta.statusadministrativo = 3`) se aplica en `report of element` sobre las mismas uniones del informe, sin `sys_pk IN (SELECT …)`: las referencias y partes son N:1 y no multiplican renglones. En `list` igual cuando la lista ya une esas rutas (sin `fields`, o con `fields` que las incluyen); si no, sigue la subconsulta. La lectura de un documento (`read`, alcance al escribir) sigue con subconsulta.

**Para revisar el SQL**: `cfg.report_trace` (una lista) recibe `{sql, params}` de cada consulta de un informe.

### 3.9 Lo nuevo de 1.8: solo las uniones que se usan y corte pedido (`report_limit`)

**Solo las uniones que usa el informe.** En `report of element` el motor ya no une todas las referencias y partes declaradas en el elemento: une las que nombra la consulta (columnas de `group` y `measure`, `where` del informe y del elemento, parámetros recibidos, `having`, orden y el alcance del elemento: `own`, `where`) y aquellas de las que cuelgan. Solo se quita una unión a la **llave de su entidad** (`LEFT JOIN` que trae un renglón a lo más), así que los renglones, los grupos y los totales no cambian. Una referencia a otra columna única se sigue uniendo siempre. `list` y la lectura de documentos no cambian.

**Corte pedido: `cfg.report_limit`.** Quien llama al motor puede pedir cuántos renglones quiere (`cfg.report_limit = n`; 0 o sin poner, sin corte). El servicio de DDM de `dbext` lo usa con `limit` (200 por omisión, 2000 a lo más).
- El corte es de los **renglones del último nivel**, en el orden del informe (`order`, o el de los grupos). Si el informe declara `limit` y es menor o igual que `n`, manda el del informe.
- **Si los grupos caben en `report_max_rows`** (1.8.1), se piden todos en la misma consulta de siempre (hasta `report_max_rows + 1`): los totales y subtotales se suman de ellos como sin corte (§3.8), `rows_total` es su cuenta y solo se arman los `n` primeros. Así el corte nunca hace más consultas que el informe completo (la consulta de renglones puede ser la cara: un año de ventas netas).
- **Si pasan de `report_max_rows`** (o `report_max_rows` es 0), el corte va **en el SQL**: se usan los `n` primeros de los traídos (o se piden `n + 1`), y los totales y la cuenta salen de consultas aparte.
- **`totals` y `count` son siempre de todo**: si se cortó en el SQL, salen de su propia consulta (la de totales, como con `limit`); si no, como siempre. Los subtotales de los niveles de arriba que aparecen son los de todo el grupo, aunque el grupo quede cortado.
- La respuesta trae además **`truncated`** (verdadero si faltaron renglones) y **`rows_total`** (cuántos renglones tendría completo, la cuenta de los grupos traídos o, si se cortó en el SQL, `SELECT COUNT(*)` de la consulta de renglones sin orden ni límite; si el informe declara `limit`, a lo más ese). Sin `report_limit` la respuesta es la de siempre, sin esos campos.
- `report_max_rows` (217) no aplica cuando hay corte: el informe contesta siempre. Sin corte, 217 como antes.
- Con `having` y más de un `group` (los totales solo se pueden sumar de los grupos) se traen todos los grupos y se corta al armar la respuesta.
- `report … from sql` sin `measure`: se cortan los renglones de la consulta (`n + 1`); si sobran, los totales (suma de cada columna numérica) y `count` salen de `SELECT SUM(…), COUNT(*)` sobre la consulta. Con `measure`, como un informe declarativo.
- Tableros: `elem.api.__dash_full` (y `run: 1` de `dbext`) corta cada tabla y gráfica; los **indicadores** (`elem.kpi`) se calculan siempre con todos los renglones.
- Con columnas de punto flotante (`double`), un total cortado en el SQL (suma de SQL) puede diferir en los últimos decimales del mismo total sin corte (suma de los grupos, §3.8), como entre 1.6 y 1.7.
- La caché de resultados distingue el corte pedido.

```json
"data": { "report": "cxc.documentos_al_corte", "rows": [ … 200 renglones … ],
          "totals": { "saldo": 592629.61, "saldo_mn": 592629.61 }, "count": 29561,
          "truncated": true, "rows_total": 29561, … }
```

**Armado de los renglones.** Los ciclos que arman los renglones de salida, la suma de los grupos (§3.8) y los renglones de `from sql` ya no llaman a funciones por celda (nombres de columna precalculados). Con 49,568 grupos, de 11.4 s a 7.7 s; con 60,001 renglones `from sql`, de 10.5 s a 7.6 s, con el mismo JSON. Lo que queda (unos 80 µs por renglón) es el costo del intérprete de crear cada renglón y su llave.

### 3.10 Lo nuevo de 1.9: `lookup` y `column` (de un nombre al código)

Un parámetro de igualdad puede declarar **qué informe convierte lo que escribe el usuario** (un nombre o parte de él) en el valor que recibe el informe (un código). Dos formas:

```dkl
param "producto" string title "Producto (código)" lookup "ventas.productos_buscar"
param "producto" string title "Producto (código)" lookup "ventas.productos_buscar" column "codigo"
param "cliente" on "venta.cliente.codigo" title "Cliente (código)" lookup "cxc.clientes_buscar"
```

- **`lookup`**: nombre de un `report` (el *buscador*). Su **primer parámetro** recibe el texto. Debe ser `from sql` (devuelve columnas).
- **Regla de posición.** Sin `column`, el valor sale de la **primera columna** del buscador. Con `column`, de la columna con ese nombre. El **nombre** que se muestra es la **segunda** columna; si `column` señala la segunda, la primera que no sea esa.
- Solo en parámetros de igualdad (`param … on`, `string`, `number` o sin tipo). **Errores de carga (124):** `lookup` en un `range` o un `date`, y `column` sin `lookup`.
- El buscador **puede estar en otro `.ddm` o paquete**: no se exige al cargar. Un `lookup` con un nombre que no está en el modelo no es error.
- Sin `lookup` y sin `column`, la forma canónica del parámetro es la de siempre (no aparecen los campos). En la forma JSON (§3.6), `params:[{…, lookup, column}]`.

**`elem.report` no cambia** y nunca devuelve opciones: un informe se ejecuta o no. Para convertir los nombres antes de ejecutarlo está una función aparte:

`elem.lookup(cfg, nombre, params)` → `{ok, status, params, lookups, warnings}` (o `{ok: 0, error}`). No ejecuta el informe.
- `status`: **`resolved`** (en `params` ya van los códigos: se puede llamar a `elem.report` con ellos), **`options`** (algún parámetro tiene varias coincidencias: hay que elegir) o **`none`** (algún nombre no tuvo coincidencias). Si hay opciones y también un nombre sin coincidencias, `options`.
- `params`: una copia de los recibidos, con el código en cada parámetro resuelto; los que no se resolvieron quedan como llegaron.
- `lookups`: uno por parámetro con `lookup` que traía un texto: `param`, `text`, `status` (`resolved`, `options`, `none` o `as_is`), `report` (el buscador), `column` y `name_column` (de dónde salen valor y nombre), `value` y `name` si se resolvió, `columns` y `rows` (hasta 20; la columna del valor primero) si hay opciones o ninguna, y `more` (1 si pudo haber más de las que se muestran: 20 o más, o el buscador cortó).
- Un parámetro sin texto (ausente, nulo o vacío) no se busca.

**Reglas para resolver un parámetro** (sin distinguir mayúsculas ni espacios de los extremos):
1. si el texto es igual al **valor** (código) de un renglón, ese;
2. si hay **un solo** renglón, ese;
3. si **uno y solo uno** se llama exactamente igual (columna del nombre), ese;
4. si hay varios, incluidos dos o más con el mismo nombre exacto, **`options`**;
5. sin renglones, **`none`**.

**Sin buscador o sin su privilegio, el texto pasa tal cual, como código** (`as_is`): el informe lo recibe igual que antes de 1.9.

**Dónde está el buscador.** Si la configuración trae el puntero **`cfg.lookup`** (nombre de una función, como `authorize`; §8.6 del ESPEC), el motor se lo pide siempre a esa función: recibe `ctx` con `report` (el buscador), `text` y `limit` (20), deja el resultado del buscador (como el `data` de `elem.report`: `columns` y `rows`) en `ctx.result` y devuelve 1; devuelve 0 si no lo conoce o el usuario no puede usarlo (el texto va tal cual). Así un buscador de otro paquete se encuentra con el índice del sistema (en V12, `dbext` con `sys_ddm_index`). **Sin puntero**, el motor lo busca en el modelo cargado y revisa su `action` con el `cfg.authorize` de siempre (204 = tal cual).

- Una `column` que el buscador no trae es **225** con las columnas que sí trae («el buscador 'x' no trae la columna 'clave'; trae: codigo, producto, unidad»). También 225 si el buscador no es `from sql` o no tiene parámetros.
- **Tableros:** `elem.lookup` acepta el nombre de un tablero. Un tablero solo recibe `period` y sus informes reciben los parámetros que les pasa el tablero, así que no hay nada que resolver: `resolved` y `lookups` vacío.
- `elem.lookup_one(cfg, buscador, columna, texto)` → `{ok, lookup}`: las mismas reglas para un texto y un buscador dados, sin un `param` que lo declare (por ejemplo, un buscador deducido por convención en un sistema con paquetes viejos).

```json
{"ok": 1, "status": "options", "params": {"producto": "pizza hawaiana", "periodo": "month"},
 "lookups": [{"param": "producto", "text": "pizza hawaiana", "report": "ventas.productos_buscar", "column": "codigo",
              "name_column": "producto", "more": 0, "columns": ["codigo", "producto", "unidad"],
              "rows": [{"codigo": "A2", "producto": "Pizza Hawaiana", "unidad": "PZA"},
                       {"codigo": "A3", "producto": "Pizza Hawaiana", "unidad": "KG"}], "status": "options"}]}
```

Pruebas: `pruebas/pruebas19.dkl` (modelo `modelo/v19.ddm` y `modelo/errores19/`), en los 4 motores con `motores/correr-motores.sh`.

## 4. `dashboard`

```
dashboard "<nombre>" [title "…"] [action "…"]
{
	period default "<periodo>"
	kpi "<título>" = "<expresión>" [format number|money|percent]
	kpi "<informe>" measure "<medida>" [title "…"]        // atajo de total(informe.medida)
	chart "<informe>" [measure "<medida>"] type bar|line [period "<expresión de periodo>"] [title "…"]
	table "<informe>" [period "<expresión de periodo>"] [title "…"]
	note "<texto>"
}
```

### 4.1 Periodo del tablero y enlace automático

- `period default` fija el periodo inicial; quien consulta lo cambia (hoy, el mes pasado, de tal a tal fecha).
- Sin escribir nada:
  - informe con un parámetro `range`: recibe el periodo del tablero;
  - informe con un parámetro `date`: recibe `end(periodo)`;
  - informe sin parámetros de tiempo: da su valor.
- Un informe con más de un parámetro de tiempo necesita que el tablero diga cuál recibe qué (`informe.medida[param: expresión]`); si no, error al cargar.

### 4.2 Expresiones de `kpi`

| Forma | Resultado |
|---|---|
| `total(informe.medida)` | El total del informe |
| `sum`, `avg`, `min`, `max` de `informe.medida` | Agregado sobre los renglones del último nivel (sin subtotales), respetando el `limit` del informe |
| `count(informe)` | Número de renglones |
| `informe.medida[<periodo>]` | El mismo informe ejecutado con otro periodo |
| `+ - * /`, paréntesis, `round`, `if`, `ifnull` | Aritmética del lenguaje de `measure` |

- Se pueden combinar medidas de dos o más informes en una sola expresión.
- Solo se combinan números, no renglones (cruzar dos informes por llave no es un `kpi`).
- División entre cero: «sin dato», no error.
- Cada combinación distinta de informe y periodo se ejecuta una sola vez por tablero.

### 4.3 Aritmética de periodos

| Función | Tipo | Resultado |
|---|---|---|
| `periodo` | rango | El del tablero |
| `prev(p)` | rango → rango | Periodo inmediato anterior de la misma duración; mes completo → mes anterior completo |
| `shift(p, n, day\|month\|year)` | rango/fecha → igual | Desplazado n unidades |
| `start(p)`, `end(p)` | rango → fecha | Fecha inicial o final |
| `month(d)`, `year(d)`, `ytd(d)` | fecha → rango | Mes, año o lo que va del año que contiene la fecha |
| `range(a, b)` | fechas → rango | Rango entre dos fechas |
| `today()` | fecha | Fecha del servidor de base de datos |

Los tipos se revisan al cargar: pasar una fecha a un parámetro `range` sin convertirla es error al cargar.

Ejemplos:

```
kpi "Cobrado vs. mes anterior"    = "total(cobros.cobrado) / total(cobros.cobrado[prev(periodo)]) - 1" format percent
kpi "Cobrado / vencido al inicio" = "total(cobros.cobrado) / total(saldos.vencido[start(periodo)])" format percent
kpi "Venta promedio mensual"      = "avg(ventas_mes.ventas)"
chart "ventas_mes" type "line" period "ytd(end(periodo))"
```

`compare` deja de existir como regla aparte: es `[prev(periodo)]`.

### 4.4 Ejecución y respuesta

Ver §5: el tablero responde primero su plan; las ejecuciones y los indicadores se piden por separado.

## 5. Ejecución y representación JSON

El objetivo es que un tablero nunca sea una operación larga que bloquee a quien lo pide.

### 5.1 Plan del tablero

`elem.dashboard(cfg, nombre, params)` no ejecuta informes: responde de inmediato con su **plan**.

```json
{"dashboard": "direccion", "title": "…",
 "period": {"from": "2026-12-01", "to": "2026-12-31"},
 "executions": [
   {"id": "e1", "report": "cobros", "params": {"periodo": {"from": "2026-12-01", "to": "2026-12-31"}}},
   {"id": "e2", "report": "cobros", "params": {"periodo": {"from": "2026-11-01", "to": "2026-11-30"}}},
   {"id": "e3", "report": "saldos", "params": {"corte": "2026-12-31"}}],
 "kpis":   [{"id": "k1", "title": "Cobrado vs. mes anterior", "expr": "…", "format": "percent", "uses": ["e1", "e2"]}],
 "charts": [{"id": "c1", "title": "…", "type": "line", "uses": "e4", "measure": null}],
 "tables": [{"id": "t1", "title": "…", "uses": "e5"}]}
```

- Las ejecuciones son únicas: la misma combinación de informe y parámetros aparece una sola vez aunque la usen varias piezas.
- Los parámetros ya van resueltos (aritmética de periodos aplicada).

### 5.2 Ejecuciones independientes

- Cada ejecución se pide por separado a `report` con sus parámetros. Quien consume las pide en paralelo (la FastCGI atiende varias a la vez) y cada pieza aparece cuando llega.
- Un informe lento o que falla solo afecta a sus piezas.
- **Caché de resultados** con llave informe + parámetros + conexión, vigencia corta configurable (1 minuto por omisión), compartida entre piezas y usuarios.
- **Límites por ejecución:** tiempo máximo y máximo de renglones, configurables. Si se exceden, la ejecución responde un error propio («tardó demasiado» / «demasiados renglones») y el resto sigue.

### 5.3 Valor de los indicadores

`elem.kpi(cfg, tablero, kpi, params)` evalúa la expresión con los resultados de sus ejecuciones (de la caché, o ejecutándolas si no están). Devuelve `{"id", "value", "format", "executions": [{id, report, params}]}`. La expresión se evalúa solo en el motor; no hay evaluador en JavaScript.

### 5.4 Respuestas

| Operación | JSON |
|---|---|
| `read` | Documento: escalares, referencias como objeto, colecciones como arreglo, `sys_pk`/`sys_guid`/`sys_recver` |
| `list` | `{items, page, size, total, summary}`; renglones sin colecciones |
| `report` | `{report, title, groups, measures, rows, totals, count, params}` (§3.5) |
| `dashboard` | Plan (§5.1) |
| `kpi` | Valor de un indicador (§5.3) |

## 6. Representación XML

Una sola receta para todo JSON de `read`, `list`, `report`, `dashboard` y `kpi`. La conversión es un servicio aparte que consume el JSON: `element`, `report` y `dashboard` no saben de XML; Códice no sabe de bases de datos.

### 6.1 Vocabulario cerrado

| Elemento | Representa | Atributos |
|---|---|---|
| `result` | Raíz | `kind` (`document`, `list`, `report`, `dashboard`, `kpi`), `name` |
| `field` | Valor simple | `name`, `type`, `value` (sin `value` = nulo) |
| `object` | Registro anidado | `name` |
| `collection` | Arreglo | `name`; contiene `row` |
| `row` | Elemento de un arreglo | Ninguno si contiene `field`/`object`/`collection`; `type` y `value` si es un valor simple |

- Tipos: `number`, `string`, `boolean`, `date`, `datetime`. Del modelo cuando se conoce; si no, del tipo JSON.
- Valores en forma canónica: punto decimal sin separador de miles, fechas ISO, `true`/`false`. Los saltos de línea se escapan (`&#10;`).
- Orden: el del JSON. UTF-8, sin espacios de nombres. No hay otros elementos ni atributos.

### 6.2 Ejemplo

```xml
<result kind="document" name="ventas.documento">
  <field name="folio" type="number" value="120"/>
  <object name="cliente"><field name="nombre" type="string" value="Cliente A"/></object>
  <collection name="partidas">
    <row><field name="importe" type="number" value="50"/></row>
  </collection>
  <field name="observaciones" type="string"/>
</result>
```

XPath: `collection[@name='partidas']/row`, `object[@name='cliente']/field[@name='nombre']/@value`.

### 6.3 Uso

- `formato=xml` en cualquier operación, o la función de conversión sobre un JSON ya obtenido.
- El XML de un tablero junta el plan, el resultado de cada ejecución y el valor de cada indicador, para que un formato pueda imprimirlo completo.
- Para diseñar, Códice recibe un XML de muestra del mismo resultado (pocos renglones) y arma el árbol de campos con `name` y `type`.

## 7. Migración

- `report`, `dashboard`, `summary` dentro de informes y `compare` salen de `element`. Al implementarse (dkl-ddm 1.3) los usaban las pruebas del motor, los ejemplos de ventas y cobranza y la skill `devkron-dkl` (`element-informes.md`), y algunos proyectos generados que no estaban publicados.
- Un `report` o `dashboard` dentro de `element` es error de carga **111** con la indicación de sacarlo; `filter` es 111 (usar `param`) y `compare` es 111 (usar `[prev(periodo)]`).
- `summary` de `list` (totales de la lista de un elemento) no cambia: es de la lista, no de un informe.
- Se migran los modelos de prueba y los ejemplos, se reescribe la skill y se vuelven a cuadrar `ventas2` y cobranza contra los informes oficiales.

## 8. Fuera de alcance y abierto

- Pantallas y presentación (no estamos en eso).
- Cruzar informes renglón por renglón; elegir un renglón específico en un `kpi`.
- **Abierto:** parámetros del tablero distintos del periodo (sucursal, almacén) que se pasen por nombre a los informes que los declaren, con la misma regla de enlace.

## 9. Implementación en dkl-ddm 1.3

### 9.1 Gramática (`element.dkh`)

```ebnf
informe        = "report" cadena "of" ( "element" | "entity" ) cadena [ "title" cadena ] [ "action" cadena ] NL
                 "{" NL { informe_miembro } "}" NL ;
informe_sql    = "report" cadena "from" "sql" [ cadena ] [ "title" cadena ] [ "action" cadena ] NL
                 "{" NL { informe_miembro | variante } "}" NL ;                    (* 1.4, §3.7 *)
variante       = "sql" ( "mysql" | "mssql" | "postgresql" | "firebird" ) cadena NL ;
informe_miembro = "param" cadena "range" "on" cadena [ "default" cadena ] [ "title" cadena ] NL
               | "param" cadena "date" "on" cadena [ "default" cadena ] [ "title" cadena ] NL
               | "param" cadena "on" cadena [ "title" cadena ] NL
               | "param" cadena [ "string" | "number" ] [ "title" cadena ] NL                        (* sin on: solo from sql *)
               | "param" cadena ( "date" | "range" ) [ "default" cadena ] [ "title" cadena ] NL       (* sin on: solo from sql *)
               | "param" cadena [ "on" cadena | "string" | "number" ] [ "title" cadena ] "lookup" cadena [ "column" cadena ] NL   (* 1.9, §3.10 *)
               | "group" cadena [ "by" ( "day" | "week" | "month" | "year" ) ] [ "title" cadena ] NL
               | "measure" cadena "=" cadena [ "title" cadena ] NL
               | "where" cadena NL | "where" cadena "=" ( cadena | numero ) NL | "where" cadena "in" "(" lista ")" NL
               | "having" cadena NL                                                                      (* 1.7, §3.8 *)
               | "order" cadena NL | "limit" numero NL | "note" cadena NL ;
tablero        = "dashboard" cadena [ "title" cadena ] [ "action" cadena ] NL "{" NL { tablero_miembro } "}" NL ;
tablero_miembro = "period" "default" cadena NL
               | "kpi" cadena "=" cadena [ "format" ( "number" | "money" | "percent" | cadena ) ] NL
               | "kpi" cadena "measure" cadena [ "title" cadena ] NL
               | "chart" cadena [ "measure" cadena ] "type" ( palabra | cadena ) [ "period" cadena ] [ "title" cadena ] NL
               | "table" cadena [ "period" cadena ] [ "title" cadena ] NL
               | "note" cadena NL ;
```

`report` y `dashboard` van al nivel de `model`, junto a `entity` y `element`. Sin `period default`, el tablero usa `month`.

### 9.2 Carga

- `elem.views.compile(archivos, &S)` arma informes y tableros desde los mismos `.ddm` del modelo, aparte de la forma canónica de los elementos; `elem.views.load` los guarda en caché (`views-<md5>.json`, junto a la del modelo) y `elem.views(cfg)` los carga la primera vez que se pide un informe o tablero. CRUD no los toca.
- `of entity`: la entidad se ve como un elemento de solo lectura cuyas columnas `ref:` son objetos con las columnas no `sys_` de la entidad referida; borrado lógico solo si la tabla tiene `sys_deleted`.
- Revisiones al cargar: referencias inexistentes y `@param` no declarado (104), un `param` `range` sobre una ruta que no es fecha o usado como valor (124), expresiones de `kpi` y de periodo mal formadas o con tipos que no casan (125), informe con dos parámetros de tiempo sin enlace por nombre (125).
- Enlace por nombre en un `kpi`: `informe.medida[param: expresión, otro: expresión]`. Un rango pasado a un parámetro `date` se convierte en `end(rango)`; una fecha pasada a un `range` es 125.

### 9.3 API DKL

| Función | Devuelve (sobre `{ok, data}` / `{ok:0, error}`) |
|---|---|
| `elem.report(cfg, nombre, params)` | `{report, title, groups, measures, rows, totals, count, params, order, limit, note}` |
| `elem.report_json(cfg, definicion, params)` | Igual, con un informe dado como JSON: `{name, of:{element\|entity}, title, action, params:[{name, kind, on, default, title}], groups, measures, where:[], having, order, limit, note}` (`having` desde 1.7) |
| `elem.lookup(cfg, nombre, params)` (1.9) | Sin sobre `data`: `{ok, status, params, lookups, warnings}` (§3.10); no ejecuta |
| `elem.lookup_one(cfg, buscador, columna, texto)` (1.9) | `{ok, lookup}` (§3.10) |
| `elem.dashboard(cfg, nombre, params)` | Plan (§5.1): `{dashboard, title, note, period, executions, kpis, charts, tables}` |
| `elem.kpi(cfg, tablero, kpi, params)` | `{id, title, value, format, executions}`; `kpi` es el `id` (`k1`…) o el título; `value` nulo = sin dato |
| `elem.xml.from(&data, kind, nombre, &tipos)`, `elem.xml.document(…)` | XML del §6 sobre cualquier JSON ya obtenido (`element.xml.dkh`) |

Parámetros: un `range` acepta `{"from", "to"}`, una lista de dos fechas `["aaaa-mm-dd","aaaa-mm-dd"]` (1.8.3; con otro número de elementos, **218**), una palabra de periodo (`today`, `week`, `month`, `year`, `last N days`) o `"aaaa-mm-dd,aaaa-mm-dd"`; un `date`, `aaaa-mm-dd` o `today`. En el tablero, `period` con las mismas formas. Fecha de hoy: la del servidor de base de datos.

Configuración (`cfg`): `lookup` (1.9; puntero a la función que encuentra y corre un buscador, §3.10), `report_limit` (1.8; renglones que se piden, sin corte por omisión; §3.9), `report_max_rows` (10000), `report_timeout` en segundos (30; tiempo máximo de la sentencia en MySQL, PostgreSQL y Firebird, y revisión del tiempo transcurrido en todos) y `report_cache` en segundos (60; 0 la apaga). `report_trace` (1.7): una lista que recibe `{sql, params}` de cada consulta. La caché es del proceso (`Devkron.Ext.Threads`) y, si no está, solo de la ejecución.

### 9.4 Errores nuevos

| Código | Cuándo | HTTP |
|---|---|---|
| 118 | Informe o tablero escrito dos veces | — (validador) |
| 125 | Expresión de `kpi` o de periodo inválida, o tipos de periodo que no casan | — (carga) |
| 213 | Informe, tablero o `kpi` inexistente | 404 |
| 216 | La ejecución tardó demasiado | 504 |
| 217 | Demasiados renglones | 422 |
| 218 | Parámetro o periodo inválido | 400 |
| 127 | Consulta de `from sql` ausente o que no es de solo lectura (1.4) | — (carga) |
| 223 | `from sql` sin consulta para el motor de la conexión (1.4) | 500 |
| 225 | `lookup`: el buscador no trae la `column` pedida, no es `from sql` o no tiene parámetros (1.9) | 500 |
| 202 | `elem.run(…, "report", …)`: los informes ya no cuelgan del elemento | 404 |

### 9.5 HTTP (`element.api.dkh`)

```
GET  /<prefijo>/_report/<informe>?p.<param>=valor | ?params=<json>
POST /<prefijo>/_report                      {"report": {…definición JSON…}, "params": {…}}
GET  /<prefijo>/_dashboard/<tablero>[?period=…]          plan
GET  /<prefijo>/_dashboard/<tablero>/<kpi>[?period=…]    valor de un indicador
```

`formato=xml` en cualquier GET (`read`, `list`, informe, tablero, indicador) responde el XML del §6; el del tablero junta plan, ejecuciones y valores. Con `muestra=1`, XML de muestra (a lo más 3 renglones) para diseñar.

### 9.6 Pantallas de CRUD-L

`elem.crudl.bind_analisis` sigue: el índice lista los informes `of element` del elemento, los `from sql` del modelo (1.4) y los tableros que los usan; `?_view=informe-<nombre>` y `?_view=tablero-<nombre>` funcionan sobre `elem.report`, el plan y `elem.kpi`, con lo mínimo (sin prioridad de diseño).
