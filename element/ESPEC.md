# DDM extendido: dialecto `element` (sinónimo `document`). Especificación

**Fuente de verdad del dialecto.** Vive en `Induxsoft/dkl-ddm` (D80); la versión del motor está en `src/dkl-ddm.version` (1.4.0: §3.18 a §3.23, §4.4.1, §7.1 y §8.6; 1.3: informes y tableros fuera de `element`; 1.2: `expose` y `hide`, §3.17). Nació como la versión 0.2, prototipo del 2026-12-17 (motor implementado y probado con `pruebas/pruebas.dkl`). Desde la 1.0.1 se distribuye con el núcleo de V12 (D96).

- Parte de `../docs/diseno-motor-v2.md` (diseño v2) y de `../docs/resumen.md` §6.
- Coincide con el contrato interno del motor (`notas/contrato.md`). Si el código cambia, se corrigen los dos.
- La sintaxis corresponde uno a uno con los `#def`/`#pattern` de `src/element.dkh`, probados en Devkron 2.
- Describe lo implementado en `src/`. Lo marcado **(prototipo)** es comportamiento especificado que el motor todavía no cumple, o una limitación conocida del motor actual.
- Lo marcado **(provisional)** es una decisión tomada para poder avanzar. Todas están reunidas en el §17 con la leyenda «decisión provisional — confirmar con Emmanuel».

## Principio: la plomería se declara

El objetivo del dialecto es que **la plomería quede descrita de forma declarativa y no programada**: menos errores, menos texto y **validación determinista** (validador del §15.3).

- **Se declaran**: folios y consecutivos (`folio`, `next()`), validaciones de una operación (`require`, `check`), importes de renglón, totales y contadores (`compute`, `virtual`), valores iniciales y cambios de estado (`set` con `when`), discriminadores (`fixed`), protección, claves, referencias y colecciones.
- **Los ganchos DKL (`pre`, `init`, `pos`, `ext`) son solo para lógica de negocio real**: reglas que no caben en una expresión, afectar otros documentos o tablas, avisar a otros paquetes, llamar servicios. Un elemento de catálogo o un documento sencillo no debe necesitar ninguno.
- El validador recuerda con la advertencia **131** cada elemento que usa ganchos.
- **El motor es una capa genérica (1.4).** Lo que depende del sistema (quién es el usuario, qué vale una variable, cómo se forma un folio con máscara, quién ve qué registros, dónde se guardan los archivos, qué eventos se avisan) no está en el núcleo: son **funciones de la configuración** (`cfg`, §8.6) que escribe el sistema. El adaptador `element.v12.dkh` trae las de V12 (§12.6).

## Índice

1. Alcance, relación con DDM y tiempos
2. Gramática
3. Semántica de cada construcción
4. Expresiones (`compute`, `virtual`, `set`)
5. Forma del JSON
6. Operaciones
7. Ganchos `pre`, `init`, `pos` y `ext`
8. Convención de llamada a DKL
9. Herencia
10. Capa de consultas independiente del motor de base de datos
11. Listado
12. Endpoint CRUD-L automático
13. Generador de `viewmodel` de ejemplo
14. Generador de clase JS y cliente declarativo
15. Errores y validador
16. Ejemplos completos
17. Decisiones provisionales y problemas encontrados

---

## 1. Alcance, relación con DDM y tiempos

### 1.1 Qué es

Un **elemento** es un documento: una entidad raíz, sus referencias (como objetos), sus partes uno a uno, sus colecciones de filas y las operaciones permitidas. Viaja como **un objeto JSON**. El modelo regula la entrada y la salida de datos y elimina la plomería del viaje. La lógica de negocio sigue en funciones DKL, que el modelo solo nombra (ganchos).

`element` y `document` son **sinónimos** (provisional, P11): producen el mismo nodo. Se revisó `dkli.dkh` de Devkron 2.0.4 (171 líneas) y no define patrones con `document` ni `element`.

### 1.2 Relación con el DDM de entidades

| Pieza | Dialecto | Archivo de patrones | Tiempo | Lo usa |
|---|---|---|---|---|
| `entity`, `abstract`, `enum`, `index`, campos `@"col" tipo` | DDM de entidades (sin cambios) | `ddm.dkh` | Instalación | `install-model` |
| `TableModel`, `EnumModel` | Entidades abstractas de Induxsoft | `induxsoft.abstracts.ddm` | Instalación | `install-model` y motor |
| `element`/`document` y sus miembros | Este dialecto | `element.dkh` | Carga y petición | Motor (`src/`) |

- El motor **lee** las entidades para validar y para saber columnas, tipos, referencias (`ref:`), claves (`key`, `autoincrement`) e índices únicos. Nunca crea ni altera tablas: eso sigue siendo de `install-model`.
- El motor conoce los campos de `TableModel`: `sys_pk` (identidad autonumérica), `sys_guid` (clave por omisión, `string(32)` único), `sys_recver` (concurrencia optimista), `sys_deleted` (borrado lógico), `sys_timestamp` y `sys_dtcreated` (los llena el motor).
- Una columna `ref:` a una entidad que desciende de `EnumModel` (directamente o a través de abstractos) se trata como **campo escalar** (su `id`) en todo el elemento: en el JSON, en `when`, `protected`, `set`, `require`, expresiones y validación. Nunca viaja como objeto (P3, resuelto).
- Las entidades raíz, de parte y de colección deben tener `sys_pk` (derivar de `TableModel`). **(provisional)**: entidades sin `sys_pk` quedan fuera del prototipo.

### 1.3 Tres tiempos

| Tiempo | Qué ocurre | Maquinaria |
|---|---|---|
| Instalación | Las entidades se comparan con el modelo acumulado y se crean o amplían tablas | La actual de DDM; ignora los nodos `element` |
| Carga | Se ejecuta el `.ddm`, se recorren los nodos `element`, se resuelve la herencia, se valida contra las entidades y se guarda la **forma canónica** en caché (memoria y archivo JSON) con huella de las fuentes | `elem.load` (cargador), llamado en la primera `elem.run` |
| Petición | El motor atiende una operación sobre un elemento | `elem.run`, endpoint CRUD-L |

### 1.4 Cómo se incluye

En el `.ddm`, después de `ddm.dkh`:

```dkl
#include "ddm.dkh"
#include "element.dkh"
model "mi_modelo"
{
	#include "induxsoft.abstracts.ddm"
	entity "venta" : "TableModel"
	{
		@"folio" int
	}
	element "Venta" of "venta"
	{
		key "sys_guid"
	}
}
```

- Los elementos pueden vivir en el mismo archivo que las entidades (como `pruebas/modelo/ventas.ddm`) o en otro `.ddm`. El diseño recomienda separarlos; el instalador ignora los nodos `element` en cualquier caso.
- El cargador recibe una ruta o una lista de rutas separadas por comas; las entidades pueden estar en un archivo y los elementos en otro.
- **Un `.ddm` puede incluir otros `.ddm`** (1.6), incluso hacer solo eso: `#include "ventas/_ddm/ventas.ddm"` dentro de `model { … }`. Devkron inserta el contenido cada vez, así que lo que llega por dos caminos aparece dos veces en el árbol. El cargador lo resuelve:
  - `element`, `report` y `dashboard`: **vale el último**.
  - `entity`: **se suman** columnas e índices, como hace `install-model`; si uno se repite, vale su última declaración. Así se combinan paquetes que declaran, cada uno, solo las columnas que usan de una tabla.
    - Orden: el de la **última** declaración, y al final lo que solo traían las anteriores. Así un modelo que ya cargaba en 1.5 (donde la última reemplazaba a las demás) compila igual, con los campos de sus elementos en el mismo orden.
- El archivo de caché se revisa contra el tamaño y la fecha de las rutas que se pasan al cargador, **no** de lo que ellas incluyen: si cambia un archivo incluido hay que borrar la caché, o trabajar sin ella (`carpeta_cache` = `""`).

En el programa que usa el motor (detalle en `README.md`), un solo include después de las bibliotecas estándar:

```dkl
#include "functions.dkh"
#include "serialize.dkh"
#include "dbr.dkh"
#include "ddm-element/ddm-element.dkh"

ref cfg = elem.config("lab@ddmelem", "modelo/ventas.ddm", "cache")
ref res = elem.run(cfg, "DocVenta", "create", params, input)
do elem.close(cfg)
```

### 1.5 API DKL

| Función | Qué hace |
|---|---|
| `elem.config(qname, modelos, carpeta_cache)` | Configuración: abre la conexión `qname` (la cierra `elem.close`); `modelos` = rutas separadas por comas; `carpeta_cache` = `""` sin caché en archivo. Campos que se pueden ajustar después: `engine` (`MY_SQL`), `authorize` (nombre de la función de autorización), `user`, `elements` (lista de elementos expuestos por el endpoint; `""` = todos) y los punteros de 1.4 (`var`, `mask`, `owners`, `events`, `attachment`, `attachment_dir`, §8.6) |
| `elem.run(cfg, elemento, operacion, params, input)` | Ejecuta una operación; devuelve el sobre `{ok, data, warnings}` o `{ok: 0, error: {code, message}, warnings}` |
| `elem.attachment(cfg, elemento, campo, params)` | Archivo de un `attachment` (1.4, §3.22): `data` = `{name, type, size, path}` o `{…, bytes}` |
| `elem.close(cfg)` | Cierra la conexión si la abrió `elem.config` |
| `elem.model(cfg)` | Forma canónica de la configuración (con caché) |
| `elem.compile(modelos)` | Carga y resuelve sin caché |
| `elem.load(modelos, cache)` | Carga con caché en memoria y en `cache/elements-<md5>.json` (se invalida por la huella de los archivos) |
| `elem.element(S, nombre)` | Elemento de la forma canónica, **sin distinguir mayúsculas** (201 si no existe) |
| `elem.http_status(res)` | Código HTTP de un resultado (§12.3) |
| `elem.api.handle(cfg)` | Atiende la petición HTTP actual (§12) |
| `elem.sample(&E)`, `elem.sample_viewmodel(&S, nombre)` | Documento de ejemplo y `viewmodel` (§13) |
| `elem.js_class(&E)`, `elem.js_module(&S)` | Clase JS de un elemento y módulo con todas (§14) |
| `elem.v12.config(modelos, cache)` | Configuración con la conexión de la sesión V12 (`session/idp/database`; no se cierra) y `authorize = elem.v12.authorize` (`src/element.v12.dkh`, se incluye aparte) |
| `elem.v12.authorize` | Adaptador de autorización V12: `dbr.apps.action.grant` con la `action` de la operación (§12.4) |

---

## 2. Gramática

### 2.1 Convenciones del analizador de Devkron

Las construcciones son patrones de `#pattern`; esto impone restricciones que la gramática respeta:

- **Un nodo por línea.** Cada construcción ocupa su propio renglón; las llaves de un bloque van en renglones propios (como en DDM).
- Una construcción **sin hijos no necesita llaves**: `key "codigo"`, `operation "cancelar" none` o `element "X" of "x"` son patrones de una línea. Con hijos, el bloque `{ … }` sigue en el renglón siguiente.
- Tipos de captura de `#pattern`: `'@x'` cadena entre comillas, `'$x'` palabra (identificador, admite puntos: `prueba.validar`), `'#x'` número, `'&x'` expresión.
- `in ( … )` se captura como **expresión** (`'&states'`) y llega al cargador como **texto** (`"1,2"` o `"1, 2"`); el cargador lo parte por comas y quita espacios.
- Las listas de campos (`"codigo, nombre"`, `"serie, folio"`, ancestros `"A, B"`) son **una sola cadena** separada por comas; el cargador la parte y quita espacios.
- Las palabras del dialecto van en minúsculas.

### 2.2 EBNF

Terminales: `cadena` = literal entre comillas dobles; `numero` = literal numérico; `palabra` = identificador DKL (puede llevar puntos); `NL` = fin de renglón.

```ebnf
(* Dentro de model "…" { … }, junto a las entidades *)
declaracion      = [ "abstract" ] ( "element" | "document" ) cadena
                   [ "of" cadena ] [ ":" cadena ] [ "readonly" ] NL [ bloque_elemento ] ;   (* readonly: 1.4, §3.18 *)

bloque_elemento  = "{" NL { ( miembro | clave | parte | coleccion | entrada
                            | protegidos | perspectiva | fijo | borrado | calculo | virtual
                            | folio | operacion | total | orden
                            | filtro | propio | adjunto | predeterminado ) } "}" NL ;   (* filtro, propio y adjunto: 1.4 *)

(* Miembro: alias de columna y, si es referencia, objeto con campos *)
miembro          = "@" cadena ( "as" cadena [ ":" cadena ] | ":" cadena ) NL
                   [ bloque_ref ]
                 | "@" cadena [ "as" cadena ] "json" NL ;               (* 1.4, §3.19 *)
bloque_ref       = "{" NL { ( miembro | clave | protegidos ) } "}" NL ;

clave            = "key" cadena NL ;

parte            = "part" "@" cadena [ "as" cadena [ ":" cadena ] ] NL [ bloque_parte ] ;
bloque_parte     = "{" NL { ( miembro | clave | parte | coleccion | calculo | virtual
                            | protegidos | perspectiva ) } "}" NL ;

coleccion        = "collection" cadena ":" cadena [ "by" "@" cadena ] NL [ bloque_col ] ;
bloque_col       = "{" NL { ( miembro | clave | parte | coleccion | calculo | virtual
                            | protegidos | perspectiva | predeterminado
                            | verificacion ) } "}" NL ;               (* check de renglón: 1.4, §3.14.1 *)

(* Folio declarado, solo a nivel de elemento *)
folio            = "folio" cadena [ "prefix" cadena "digits" numero | "mask" cadena ]
                   [ "by" cadena ] [ "optional" ] NL ;                 (* mask y optional: 1.4, §3.13 *)

(* Totales y orden de list, solo a nivel de elemento (§11.3, §11.4) *)
total            = "summary" cadena "=" cadena [ "by" cadena ] NL ;   (* fn(campo), count(), count(campo = valor) *)
orden            = "order" cadena NL ;                                 (* "-campo, otro" *)

(* Informe y tablero: desde dkl-ddm 1.3 van fuera de element, al nivel de model (ESPEC-report-dashboard.md §9.1).
   Dentro de un elemento son error 111. *)

(* Cálculos declarados; expr = cadena con una expresión del §4 *)
calculo          = "compute" cadena "=" ( expr | numero ) NL ;
virtual          = "virtual" cadena palabra "=" expr NL ;        (* palabra = tipo *)
asignacion       = "set" cadena "=" ( expr | numero ) NL ;
expr             = cadena ;

entrada          = "input" cadena palabra NL ;              (* palabra = tipo *)
protegidos       = "protected" cadena [ "on" ( palabra | cadena ) ]
                   [ "when" cadena "in" "(" estados ")" ] NL ;         (* on y when: 1.4, §3.20 *)
predeterminado   = "default" cadena "=" cadena NL ;                    (* §3.15 *)
filtro           = "where" ( cadena [ "=" valor | "in" "(" estados ")" ] ) NL ;   (* §3.23 *)
propio           = "own" cadena NL ;                                   (* §3.21 *)
adjunto          = "attachment" cadena [ "accept" cadena ] [ "max" numero ] NL ;  (* §3.22 *)
solo             = "only" cadena NL ;                                  (* §3.20 *)
perspectiva      = ( "expose" | "hide" ) cadena NL ;          (* uno de los dos por bloque, §3.17 *)
fijo             = "fixed" cadena ( "=" ( numero | cadena ) | "in" "(" estados ")" ) NL ;   (* in: 1.4, §3.9 *)
borrado          = "delete" ( "logical" | "physical" ) NL ;

operacion        = "operation" cadena [ "action" cadena ]
                   [ "when" cadena "in" "(" estados ")" ] [ modo ] NL [ bloque_op ] ;
estados          = valor { "," valor } ;                     (* llega como texto *)
valor            = numero | cadena | "null" ;                          (* null: 1.4 *)
modo             = "nowrite" | "none" | "replace" ;
bloque_op        = "{" NL { ( asignacion | requerido | verificacion | gancho
                            | alcance | mas_reciente | solo
                            | filtro ) } "}" NL ;                     (* filtro: solo en list *)

requerido        = "require" cadena [ "message" cadena ] NL ;   (* cadena = lista de nombres *)
verificacion     = "check" expr "message" cadena NL ;
alcance          = "scope" ( "full" | "partial" ) NL ;
mas_reciente     = "newer" cadena NL ;
gancho           = ( "pre" | "init" | "pos" | "ext" ) "do" palabra NL ;  (* palabra = función *)
```

(prototipo) El cargador acepta hoy dentro de un `bloque_ref` las mismas construcciones que en una parte o colección (también `part`, `collection`, `compute` y `virtual`) sin error 111; ahí no tienen efecto definido y no deben usarse.

### 2.3 Correspondencia con `element.dkh`

| Producción | `#def` (nodo XML y atributos) | Patrones |
|---|---|---|
| `declaracion` | `element(name)` → `<element name entity parents>`; con `abstract`: `abstractElement` → `<element … abstract="1">` | 8 + 8 (`element`/`document` × con o sin `of` y `:`) |
| `miembro` | `member(name)` → `<member name alias fields>` | `@'@name' as '@alias'`, `… as '@alias' : '@fields'`, `@'@name' : '@fields'` |
| `clave` | `key(fields)` → `<key fields>` | `key '@fields'` |
| `coleccion` | `collection(name)` → `<collection name entity link>` | sin y con `by @'@link'` |
| `parte` | `part(name)` → `<part name alias fields>` | `part @'@name'`, `… as '@alias'`, `… as '@alias' : '@fields'` |
| `entrada` | `input(name)` → `<input name type>` | `input '@name' '$type'` |
| `protegidos` | `protected(fields)` → `<protected fields>` | `protected '@fields'` |
| `perspectiva` | `expose(fields)` → `<expose fields>`; `hide(fields)` → `<hide fields>` | `expose '@fields'`, `hide '@fields'` |
| `fijo` | `fixed(name)` → `<fixed name value>` | `= '#value'` (número) y `= '@value'` (cadena) |
| `borrado` | `deletion(mode)` → `<deletion mode>` | `delete '$mode'` |
| `operacion` | `operation(name)` → `<operation name action field states mode>` | 8 combinaciones de `action`, `when … in (…)` y `'$mode'` |
| `alcance` | `scope(value)` → `<scope value>` | `scope '$value'` |
| `mas_reciente` | `newer(field)` → `<newer field>` | `newer '@field'` |
| `gancho` | `hookPre`/`hookInit`/`hookPos`/`hookExt` → `<hook phase function>` | `pre do '$function'`, etc. |
| `calculo` | `compute(name)` → `<compute name expr>` | `compute '@name' = '@expr'` y `= '#expr'` (número) |
| `virtual` | `virtualField(name)` → `<virtual name type expr>` | `virtual '@name' '$type' = '@expr'` |
| `asignacion` | `assign(name)` → `<set name expr>` | `set '@name' = '@expr'` y `= '#expr'` (número) |
| `folio` | `folio(name)` → `<folio name group prefix digits>` | `folio '@name'`, `… by '@group'`, `… prefix '@prefix' digits '#digits'`, `… prefix '@prefix' digits '#digits' by '@group'` |
| `total` | `summary(name)` → `<summary name expr by>` | `summary '@name' = '@expr'`, `… by '@by'` |
| `orden` | `orderDefault(fields)` → `<order fields>` | `order '@fields'` |
| `requerido` | `require(fields)` → `<require fields message>` | `require '@fields'`, `require '@fields' message '@message'` |
| `verificacion` | `check(expr)` → `<check expr message>` | `check '@expr' message '@message'` |
| `declaracion` con `readonly` | `elementRO`, `abstractElementRO` → `<element … readonly="1">` | 8 + 8 |
| `miembro` con `json` | `memberJson(name)` → `<member … json="1">` | `@'@name' as '@alias' json` (sin alias lo reconoce el patrón de campo de `ddm.dkh`) |
| `filtro` | `reportWhere(field)`, `reportWhereExpr(expr)` → `<where …>` (los mismos de `report`) | `where '@field' = …`, `where '@field' in (…)`, `where '@expr'` |
| `propio` | `own(field)` → `<own field>` | `own '@field'` |
| `adjunto` | `attachment(name)` → `<attachment name accept max>` | `attachment '@name'`, `… accept '@accept'`, `… max '#max'` |
| `solo` | `only(fields)` → `<only fields>` | `only '@fields'` |

### 2.4 Dónde puede aparecer cada construcción

| Construcción | Elemento | Bloque de referencia | Parte | Colección | Operación | ¿Bloque propio? |
|---|---|---|---|---|---|---|
| `@"col" as …` / `@"col" : …` | sí | sí | sí | sí | — | sí, solo si `col` es referencia |
| `key` | sí | sí | sí | sí | — | no |
| `protected` | sí | sí | sí | sí | — | no |
| `expose`, `hide` (uno de los dos) | sí | — | sí | sí | — | no |
| `part` | sí | — | sí | sí | — | sí |
| `collection` | sí | — | sí | sí | — | sí |
| `input`, `fixed`, `delete`, `folio`, `summary`, `order` | sí | — | — | — | — | no |
| `operation` | sí | — | — | — | — | sí |
| `compute`, `virtual` | sí | — | sí | sí | — | no |
| `set` | — | — | — | — | sí (operaciones que escriben) | no |
| `require`, `check` | — | — | — | — | sí (operaciones que escriben, `nowrite` y, desde 1.4, `delete`) | no |
| `scope`, `newer` | — | — | — | — | solo en `save` | no |
| `pre`, `init`, `pos`, `ext` | — | — | — | — | sí | no |
| `@"col" json` (1.4) | sí | sí | sí | sí | — | no |
| `default` | sí | — | sí | sí | — | no |
| `check` de renglón (1.4) | — | — | sí | sí | — | no |
| `where` (1.4) | sí | — | — | — | solo en `list` | no |
| `own`, `attachment` (1.4) | sí | — | — | — | — | no |
| `only` (1.4) | — | — | — | — | sí (operaciones que escriben) | no |

Cualquier construcción no admitida en un bloque (elemento, colección, parte, referencia u operación) es error de carga **111**, nunca silencio. Desde 1.4 también lo son `set`, `require`, `check` y `only` en `read`, `list` y `blank`, y `set` y `only` en `delete` (antes se aceptaban sin efecto). Limitaciones que siguen: `scope`/`newer` fuera de `save` se ignoran, y `part`/`collection`/`compute`/`virtual` dentro de un bloque de referencia no dan 111 (§2.2).

---

## 3. Semántica de cada construcción

### 3.1 Declaración

```dkl
element "DocVenta" of "venta" : "Foliado"
abstract element "Foliado"
document "NotaCredito" : "DocVenta"
```

| Parte | Significado | Validación |
|---|---|---|
| nombre | Identificador del elemento; único en la configuración | Repetido: vale el último (§1.4); escrito dos veces, el validador da **117** |
| `of "entidad"` | Entidad raíz. Obligatoria en un concreto, salvo que la herede | Falta en concreto: **102**; no existe: **103** |
| `: "A, B"` | Ancestros en orden (herencia múltiple, §9) | No definido: **108**; ciclo: **109** |
| `abstract` | Solo sirve de ancestro; no se puede pedir | Pedirlo: **201** |

**Exposición por omisión.** Un elemento concreto expone **todas las columnas de su entidad raíz** con su propio nombre, salvo:
- las columnas `sys_*` que no son `sys_pk`, `sys_guid` y `sys_recver` (P14; esas tres solo si la entidad las tiene);
- las columnas renombradas, que salen con su alias;
- las columnas de referencia, que salen como objeto (§3.3);
- las que el elemento oculta con `expose` o `hide` (§3.17, dkl-ddm 1.2).

`protected` y `fixed` no ocultan campos: los vuelven de solo lectura. Para no exponer una columna se usa `expose` o `hide`.

### 3.2 Miembro con alias

```dkl
@"statusadministrativo" as "estado"
```

- La columna se expone con el alias. Sin alias, con su nombre.
- Desde ese momento **todo el modelo usa el nombre expuesto** (P6): `when "estado"`, `protected`, `fixed`, `key`, `newer`, filtros de `list`, `ctx.doc`.
- Columna inexistente: **104**. Dos miembros con el mismo nombre expuesto (o un alias igual a otra columna expuesta): **107**.
- Un abstracto sin `of` puede declarar alias; se validan en el elemento concreto que lo hereda.

### 3.3 Referencias como objetos

```dkl
@"icliente" as "cliente" : "codigo, nombre"
{
	key "codigo"
	@"izona" as "zona" : "clave, nombre"
}
```

- Aplica a columnas con `ref:"entidad"` en la entidad. `: "campos"` sobre una columna que no es referencia: **105**. Entidad referida inexistente: **103**; campo inexistente en ella: **104**.
- **Toda referencia viaja como objeto**, declarada o no (P16), salvo las referencias a catálogos `EnumModel` (abajo). Una referencia no declarada viaja como `{ "sys_pk": …, "sys_guid": … }` (identidad y `sys_guid` si la entidad lo tiene). Sin valor: `null`.
- Objeto de una referencia declarada: `sys_pk`, `sys_guid` + campos de sus claves + campos de `: "…"` + miembros y referencias anidadas del bloque.
- El bloque anida referencias de la entidad referida, **sin límite de profundidad pero siempre declarado**: nunca se expande solo.
- **Referencias a `EnumModel` (P3, resuelto):** una columna `ref:` a una entidad que desciende de `EnumModel` (directamente o por abstractos) no es referencia para el elemento sino **campo escalar** con el `id`: viaja como número, se usa por su nombre expuesto en `when`, `protected`, `set`, `require`, `check`, `compute` y filtros, y no se resuelve ni se valida contra el catálogo al escribir. En `ventas.ddm`, `statusadministrativo` es `ref:"estadodoc"` y viaja como `"estado": 1`.
- `protected` dentro del bloque protege campos de la referencia; sin efecto práctico, porque al escribir solo se toma la identidad. Un `protected "cliente"` en el elemento protege la referencia completa: se ignora en la entrada.
- Clave de la referencia: `key` dentro de su bloque (P2). Si no se declara, `sys_guid` si la entidad lo tiene; `sys_pk` siempre sirve.
- Dentro de un bloque de referencia, `@"col" as "alias"` sobre una columna que no es referencia la renombra y la agrega a los campos del objeto (provisional).
- **Al escribir solo cuenta la identidad del primer nivel** (§3.4.3). Lo demás del objeto se ignora: nunca se modifica al cliente a través de la venta.
- **Al leer**, el motor une (`LEFT JOIN`) solo los niveles que la petición usa (en `list`, según `fields`; en `read`, todo lo declarado).
- Ciclos al resolver (un nivel que vuelve a sí mismo): **109** (provisional; con anidación siempre declarada no pueden aparecer en el prototipo).

### 3.4 Claves declaradas

```dkl
key "sys_guid"
key "serie, folio"
```

#### 3.4.1 Reglas

| Regla | Detalle |
|---|---|
| Varias, en orden | Se prueba la primera cuyos campos vienen completos; si no encuentra, la siguiente |
| Compuestas | Varios campos en una línea, separados por coma |
| Unicidad | Debe existir en la entidad un índice único con **exactamente** esos campos, o un campo `unique` si es uno solo (`sys_pk` y `sys_guid` de `TableModel` cumplen). Si no: **110** |
| Por omisión | `[["sys_guid"]]` si la entidad tiene `sys_guid`; si no, solo `sys_pk` |
| Qué campo sirve | Código o guid, nunca un texto descriptivo |
| Dónde | Elemento (identidad del documento), bloque de referencia, parte o colección (identidad de esas filas) |
| Campos | Nombres expuestos (P6). Inexistente: **104** |

#### 3.4.2 Identidad del documento

Orden de resolución en `read`, `update`, `delete`, `save` y operaciones propias que escriben:

1. `params.id` (`sys_pk`).
2. `sys_pk` del JSON de entrada.
3. `params.key` (objeto con los campos de una clave).
4. Campos de clave presentes en el JSON de entrada, clave por clave en el orden declarado.

- Si llegan `sys_pk` y una clave que resuelve a otro registro: **208**.
- Sin identidad: **209**. Identidad que no encuentra registro (o registro excluido por `fixed` o `sys_deleted`): **205**.
- La identidad se lee del JSON **antes** de filtrar `protected` (provisional): así `key "serie, folio"` sirve aunque `folio` esté protegido.
- En `create`, si alguna clave con todos sus campos presentes ya existe: **212**.

#### 3.4.3 Identidad de una referencia al escribir

El valor de una referencia en la entrada es un objeto (o `null`):

1. Si trae `sys_pk`, se usa; si además trae campos de clave y resuelven a otro registro: **208**.
2. Si no, se prueban las claves de la referencia en orden (solo las que vienen completas); la primera que encuentra gana.
3. Ninguna encuentra: **207**. La venta no crea al cliente ni lo deja en nulo.
4. `null` deja la columna en `NULL`; si la columna es `required`: **210**.
5. **(provisional)** Un número en lugar del objeto se toma como `sys_pk`.

La resolución ocurre **dentro de la transacción** (paso 9 del flujo, §6.3).

#### 3.4.4 Clave por la columna de enlace y tablas sin `sys_pk` (1.4)

- En una **colección**, el índice único que respalda la clave puede incluir la **columna de enlace** con el padre: `key "almacen, producto"` vale con un índice único `(idoc, almacen, producto)`, porque dentro de un documento el enlace es siempre el mismo. No hace falta nombrarla.
- Un renglón que llega sin `sys_pk` ni `sys_guid` y con la clave completa **es** el renglón guardado con esa clave: se completa con lo guardado antes de calcular, así que un `compute` ve los campos que no se enviaron. (Hasta 1.3 solo se completaba por `sys_pk`.)
- `key "id"` se admite en una tabla cuya **llave primaria** es otra columna (sin `sys_pk`): la llave primaria cuenta como índice único. Una columna autonumérica nunca se pide como obligatoria ni se escribe.
- La comparación de claves numéricas es por valor (`5` y `"5"` son la misma).

### 3.5 Partes

```dkl
part @"idomicilio" as "domicilio"
part @"idomicilio" as "domicilio" : "calle, cp"
```

- Objeto uno a uno que **pertenece** al documento y se guarda con él. La columna debe ser referencia (**105**).
- En el JSON tiene la misma forma que una referencia. Sin `: "campos"` expone todas las columnas de la entidad de la parte (con las reglas del §3.1); con campos, solo esos más `sys_pk`, `sys_guid` y `sys_recver`.
- Escritura (provisional):
  - objeto presente y la columna estaba vacía → se inserta la fila de la parte y se enlaza;
  - objeto presente y ya había parte → se actualiza esa misma fila (un `sys_pk` distinto en el objeto: **208**);
  - `null` → se pone la columna en `NULL` y se borra la fila de la parte;
  - ausente → no se toca.
- Se escribe **antes** que la raíz (la raíz necesita su `sys_pk`). Al borrar el documento con borrado físico, se borra la parte.
- Admite bloque con miembros, claves, partes y colecciones propias.

### 3.6 Colecciones

```dkl
collection "partidas" : "dventa"
collection "pagos" : "dventapago" by @"iventa"
```

- Filas hijas de la entidad indicada (inexistente: **103**).
- **Enlace**: si la entidad hija tiene exactamente una columna `ref:` hacia la entidad del padre, esa es el enlace; si tiene cero o más de una, es **106** salvo que se declare `by @"columna"` (columna inexistente: **104**).
- La columna de enlace **no viaja** en la fila (P15).
- Cada fila expone todas las columnas de la entidad hija (reglas del §3.1); sus referencias, alias, partes y colecciones se declaran en el bloque.
- Identidad de una fila: `sys_pk` de la fila; si no, sus claves (`key` en el bloque; por omisión `sys_guid`), siempre **dentro del documento** (filtradas por el enlace). Sin identidad, la fila es nueva.
- Escritura en `create`: se insertan todas. En `update` (P5):
  - colección **presente** en el JSON = verdad completa: se actualizan las filas identificadas, se insertan las nuevas y **se borran las ausentes**;
  - colección **ausente**: no se toca.
- En `save` con `scope partial`: no se borran las ausentes.
- Una fila identificada que no pertenece al documento: **205**.
- Orden: las filas se escriben después de la raíz; las colecciones anidadas después de su fila; al borrar, primero los hijos.
- `sys_recver` de las filas: el motor lo incrementa al actualizar, pero **no lo compara** (solo la raíz controla la concurrencia; provisional).
- `list` no devuelve colecciones.

### 3.7 `input`

```dkl
input "aviso" string
```

- Dato que viaja en el JSON de entrada pero **no es columna**: lo consume una función.
- Tipos: los de DDM (`int`, `decimal`, `string`, `memo`, `bool`, `date`, `datetime`, `time`). Se valida el tipo (**210**). (prototipo: la validación de tipo de `input` puede faltar.)
- Se lee en `ctx.eventdata.input` durante los ganchos (no se copia a `ctx.doc`); `require` lo revisa ahí. Nunca se escribe ni vuelve en `read` (provisional).
- Un `input` con el mismo nombre que un campo expuesto: **107**.

### 3.8 `protected`

```dkl
protected "folio, total"
```

- Campos (o referencias) que el cliente **no puede escribir**: se quitan de la entrada en silencio. Sí viajan al leer.
- **En el elemento** se aplica a los campos y referencias de la raíz. **Dentro del bloque de una colección o una parte** se aplica a los campos y referencias de esas filas (`collection "lineas" : "dcotizacion"` con `protected "precio"` dentro: el `precio` que mande el cliente en cada línea se ignora).
- `set`, `compute`, `folio` y los ganchos sí pueden asignarlos.
- Quedan protegidos sin declararlo: un campo con `compute`, un campo con `folio` y un campo con `fixed`.
- Las columnas `sys_*` están protegidas siempre (P14), salvo `sys_pk`, `sys_guid` y `sys_recver`, que se leen de la entrada como identidad o versión; `sys_guid` solo se escribe al crear (también `save` que crea: importación) y `sys_recver` nunca se escribe desde la entrada.
- Nombre que no es campo ni referencia: **104** (en el elemento y en los bloques). Desde 1.4 también se puede proteger una **colección** o una **parte** entera.
- Protección condicionada a la operación o al estado (`on`, `when`): §3.20.

### 3.9 `fixed`

```dkl
fixed "documento" = 4
fixed "tipo" = "A"
```

- Discriminador. Al **crear**, se asigna ese valor; al **leer, listar, actualizar y borrar**, se agrega `campo = valor` a toda consulta (un documento que no cumple es **205**); la entrada no puede cambiarlo (se trata como protegido).
- Es lo que permite varios elementos sobre una misma tabla (`Factura` y `NotaCredito` sobre `venta`).
- Campo inexistente: **104**. Valor de tipo distinto al de la columna: **210** al cargar (provisional; prototipo: puede no validarse).
- **`fixed "tipo" in (1, 2)` (1.4):** el elemento abarca varios valores. Filtra lectura y escritura igual, pero **no** protege el campo ni lo asigna: al crear, el cliente (o un `default`/`set`) da uno de la lista; si queda fuera, **220** (§3.23).

### 3.10 `delete`

```dkl
delete logical
```

- `logical`: `delete` marca `sys_deleted = 1` (y sube `sys_recver`); `read` y `list` excluyen los marcados (P9). Requiere `sys_deleted` en la entidad (si no: **104**).
- `physical` (por omisión): borra filas de colecciones (recursivo), la raíz y sus partes.
- Las referencias nunca se borran.

### 3.11 `operation`

```dkl
operation "cancelar" action "VD14" when "estado" in (1, 2)
operation "calcular" nowrite
operation "cancelar" none
operation "create" replace
```

| Parte | Significado |
|---|---|
| nombre | Estándar (`create`, `read`, `update`, `delete`, `list`, `blank`, `save`) o propia |
| `action "ID"` | Identificador de autorización. El núcleo no lo interpreta; lo pasa al adaptador (§12.4) |
| `when "campo" in (…)` | Compuerta: la operación procede solo si el valor **guardado** (`previous`) está en la lista (P17). En `create` no aplica. No se cumple: **203**. La lista admite `null` (1.4): `when "estado" in (null, 0)` incluye los documentos sin estado. Campo inexistente: **104** |
| `nowrite` | Corre `set`, cálculos y ganchos y devuelve el documento sin guardarlo |
| `none` | Quita una operación heredada o estándar (pedirla: **202**) |
| `replace` | Esta declaración **sustituye** a lo heredado de la misma operación: ganchos, `set`, `require` y `check` (§9). `action`, `when` y `confirm` heredados se conservan si no se redeclaran |

- Las operaciones estándar existen sin declararse; se declaran para agregar acción, compuerta o ganchos.
- Una operación **propia sin `nowrite`** es una actualización del documento guardado: requiere identidad (§3.4.2).
- `modo` admite un solo valor por declaración (limitación de los patrones): no se puede escribir `replace nowrite`.

### 3.12 `scope` y `newer` (solo en `save`)

```dkl
operation "save"
{
	scope partial
	newer "sys_timestamp"
}
```

- `scope full` (por omisión): las colecciones presentes son la verdad completa. `scope partial`: inserta y actualiza, no borra.
- `newer "campo"`: si el documento existe, se actualiza solo si el valor que llega es **mayor** que el guardado; si no, no se escribe, se devuelve lo guardado y se agrega la advertencia **402**. (prototipo: el cargador no valida que el campo exista.)

### 3.13 `folio`: consecutivo declarado

```dkl
folio "folio"
folio "folio" by "serie"
folio "clave" prefix "COT-" digits 5
folio "clave" prefix "COT-" digits 5 by "serie"
folio "folio" by "serie" optional           // 1.4: respeta el folio que llegue
folio "folio" mask "PED-|0000" by "serie"   // 1.4: lo forma cfg.mask
```

- A nivel de elemento. El campo es un campo de la raíz (nombre expuesto); inexistente o `sys_*`: **122**. Campo de grupo inexistente: **104**.
- Se asigna en `create` (también cuando `save` crea), **después de los `set` y antes de `init`**, dentro de la transacción, con `SELECT … FOR UPDATE`. No se asigna en `update`, en operaciones propias ni en `nowrite`.
- **Índice único obligatorio (1.5).** Lo que garantiza que no haya folios repetidos es un **índice único** de la entidad que incluya la columna del folio; `FOR UPDATE` no basta: con altas simultáneas no serializa en ningún motor (medido en MySQL, PostgreSQL, Firebird y SQL Server, `dkl-ddm_qa` T016). Sus otras columnas solo pueden ser la de `by` (que entonces es obligatoria) y las de los `fixed` del elemento; `@"col" … unique` vale si no hay `by`. El validador da **132** si falta (en una tabla externa, aviso **144**: el índice se crea en su base). El cargador no lo exige, para que ningún modelo instalado deje de cargar.
- **Alta simultánea (1.5).** Si el folio lo asignó el motor (o `cfg.mask`) y el alta falla por el índice único de ese folio o por un interbloqueo, el motor deshace todo y responde **224** (HTTP 409) «Operación simultánea rechazada, por favor reintente». **No reintenta por su cuenta** ni usa una tabla de consecutivos: repetir el alta volvería a correr ganchos y eventos. Quien llama reintenta; el siguiente intento toma el folio que sigue. Si el folio lo **capturó** el usuario (`optional`) y está repetido, el error es el de siempre (212 por la clave o el de la base): reintentar no sirve.
- **Campo numérico:** `MAX(campo) + 1` (1 si no hay filas). Un campo numérico con `prefix` es **122**.
- **Campo de texto:** entre las filas cuyo valor empieza con el prefijo, el `MAX` del número que sigue al prefijo, + 1; se rellena con ceros a `digits` dígitos y se antepone el prefijo (`COT-00001`, `COT-00002`). Sin `prefix`, el texto es solo el número (sin relleno si no hay `digits`).
- Filtrado siempre por los `fixed` del elemento; con `by "grupo"`, además por el valor del campo de grupo del documento (`IS NULL` si viene nulo). Con `delete logical` también cuentan los registros marcados (1.4.3): su folio sigue ocupando el índice único y no se repite. Lo mismo vale para `next()` (§4.5).
- El campo queda **protegido**: lo que mande el cliente se ignora.
- **`optional` (1.4):** el campo **no** queda protegido; si al crear llega con valor, se respeta (el índice único lo rechaza si se repite) y si llega vacío se asigna el consecutivo.
- **`mask "texto"` (1.4):** el texto es opaco para el motor: el folio lo da la función `cfg.mask` (§8.6), dentro de la transacción. Sin función configurada: **219**. En V12 es el autocódigo (`PREFIJO|0000`) o el nombre de la variable que lo guarda (`FXCA047`) (§12.6). No se combina con `prefix`.
- Herencia: se identifica por nombre del campo; el descendiente redefine.
- Es la forma recomendada para folios; `set "folio" = "next(folio, serie)"` (§4.5) sigue disponible.

### 3.14 `require` y `check`: validaciones declaradas de una operación

```dkl
operation "create"
{
	require "serie" message "La serie es obligatoria"
	check "importe > 0" message "El importe debe ser positivo"
	set "aprobada" = 0
}
operation "aprobar" when "aprobada" in (0)
{
	require "lineas" message "Una cotización sin líneas no se aprueba"
	check "importe < 10000 or not(aprobada)" message "Las cotizaciones de 10,000 o más requieren otra autorización"
	set "aprobada" = 1
}
```

- Solo dentro de un bloque `operation`.
- `require "a, b"` / `require "a, b" message "texto"`: cada nombre es un campo, referencia, parte, colección o `input` del elemento (si no: **104** al cargar). Está **vacío** si está ausente, es nulo, es texto en blanco o es una colección sin filas; entonces la operación falla con **210** y el mensaje declarado, o «Falta 'x'» sin `message`. Los `input` se revisan en la entrada; lo demás en `ctx.doc`.
- `check "expr" message "texto"`: expresión del mini lenguaje (§4.4) sobre los campos de la raíz; si da 0, **210** con el mensaje. Expresión inválida: **120**; nombre desconocido: **121** (al cargar).
- Corren **después de `compute`** (paso 10c del §6.3), antes de escribir, en el orden declarado (todos los `require`, luego los `check`). También corren en `nowrite`.
- Corren en `create`, `update`, `save`, operaciones propias y, desde 1.4, en **`delete`**: ahí se evalúan sobre el **documento guardado** (con sus colecciones), después de `when` y `pre` y antes de borrar. `check "estado = 1" message "Solo se borra un documento en captura"`.
- Herencia: se suman como los `set` (ancestro primero).

#### 3.14.1 `check` en una colección o una parte (1.4)

```dkl
collection "partidas" : "v14_det"
{
	compute "importe" = "cantidad * precio"
	check "cantidad > 0" message "La cantidad debe ser mayor que cero"
}
```

- Se evalúa por **cada renglón presente en la entrada**, en toda operación que escribe o calcula, después de los `compute` y antes de escribir. Si da 0: **210** con el mensaje y el renglón (`partidas[2]`).
- Ve los campos del renglón (o de la parte), sus referencias y `previous.<campo>` (el renglón guardado; nulo si es nuevo). Las colecciones anidadas llevan los suyos.

### 3.15 `default`: valor predeterminado desde una referencia

```dkl
collection "renglones" : "vt2_dventa" by @"iventa"
{
	@"iproducto" as "producto" : "codigo, descripcion, precio1"
	{
		key "codigo"
	}
	default "precio" = "producto.precio1"
	compute "importe" = "round(cantidad * precio, 2)"
}
```

- En el elemento, en una colección o en una parte (no dentro de una referencia: **111**). `default "campo" = "ref.campo"`: `campo` es un campo de esa estructura (**104**); la fuente es `<referencia>.<campo>`, la referencia es de la misma estructura y el campo debe estar **en su lista de campos declarados** (si no: **123** al cargar).
- **Servidor:** en toda operación que escribe o calcula (`create`, `update`, `save`, propias, `nowrite`), después de resolver las referencias y antes de `set`, `folio` y `compute` (paso 9a del §6.3): si el campo está ausente, nulo o es texto en blanco y la referencia se resolvió, toma el valor de la columna de la referencia (una consulta por campo). Un valor enviado (aunque sea 0) no se pisa.
- **Cliente** (`element.client.js`, §14.2): al elegir la referencia en el formulario, consulta `?_view=buscar-<elemento>` y pone el valor (aquí sí lo reemplaza: es «elegir otro producto»).
- **Por expresión:** si la fuente no es `<referencia>.<campo>`, es una expresión del mini lenguaje (§4.4) sobre la misma estructura, p. ej. `default "fecha" = "today()"`. Se evalúa en las mismas operaciones cuando el campo llega vacío y **también en `blank`** (el alta nueva ya trae la fecha del día). `next()` no se admite (**120**: use `folio` o `set`). Una fuente con punto cuyo primer segmento no es referencia ni campo: **123**.

### 3.16 `confirm`: confirmación declarada de una operación

```dkl
operation "cancelar" action "V214" when "estado" in (1, 2)
{
	confirm "¿Cancelar la venta? Esta acción no se puede deshacer."
	set "estado" = 3
}
```

- Solo dentro de un bloque `operation`. El motor no la usa: viaja en la descripción del cliente (`operations.<op>.confirm`) y `element.client.js` la pide con `confirm()` antes de enviar el formulario de esa operación. Herencia: la del descendiente reemplaza.

### 3.17 `expose` y `hide`: perspectiva (dkl-ddm 1.2)

```dkl
element "ventas.cliente_api" : "ventas.cliente"
{
	expose "codigo, nombre, rfc, telefono"
}

element "ventas.cliente_sin_costos" : "ventas.cliente"
{
	hide "limite, notas"
}
```

Sirven para declarar otra **perspectiva** de la misma tabla (por ejemplo, la que publica una API) sin exponer columnas internas.

- `expose "a, b"`: el bloque expone **solo** esos campos.
- `hide "a, b"`: el bloque expone **todos menos** esos.
- Siempre viajan, aunque no se nombren en `expose`, las columnas de identidad: `sys_pk`, `sys_guid` y `sys_recver` (P14; las que tenga la entidad). En una tabla externa ([ESPEC-externo.md](ESPEC-externo.md)) siempre viajan, además, su llave y toda columna mapeada con `map` (campos de control).
- **Dónde:** en la raíz del elemento y dentro del bloque de una `part` o una `collection` (se aplica a las columnas de esa parte o de esas filas). Dentro del bloque de una referencia no se admiten (**111**): la referencia ya elige sus campos con `: "campos"`.
- **Nombres:** los nombres **expuestos** (P6): el alias si la columna lo tiene (`@"icliente" as "cliente"` se oculta con `hide "cliente"`, no con `hide "icliente"`). Aplican a columnas: campos, referencias y partes. Las colecciones, los `virtual` y los `input` no se ocultan con `hide` (una colección no se declara si no se quiere). Un nombre que no es campo, referencia ni parte de ese nivel: **104**.
- **Mutuamente excluyentes:** `expose` y `hide` en un mismo bloque (o en la raíz de un mismo elemento): **112**. Ocultar `sys_pk`, `sys_guid`, `sys_recver` o una columna de control de una tabla externa: **112**.
- **Efecto.** Una columna oculta **no existe para el elemento**; no entra en la forma canónica:
  - **lectura:** `read`, `list` y `blank` no la devuelven; no se puede filtrar ni ordenar por ella (**303**); en `fields=` se ignora, como cualquier nombre desconocido;
  - **escritura:** si llega en el cuerpo de `create`, `update` o `save` se ignora en silencio, como un campo `protected`. Al crear, la base le pone su valor predeterminado (o `NULL`); por eso una columna obligatoria en la base (`NOT NULL` sin valor predeterminado) no conviene ocultarla en un elemento que crea: el `INSERT` falla en la base. En ese caso, `operation "create" none` en la perspectiva, o déjela expuesta y `protected`;
  - **OpenAPI** (APIs de DevEnv), **clase JS**, descripción del cliente (`elem.client_meta`), **CRUD-L** y **formularios** generados: no aparece, porque todos salen de la forma canónica.
  - **Declaraciones:** una columna oculta no se puede usar en `fixed`, `folio`, `compute`, `default`, `key`, `when`, `set`, `require`, `check`, `summary`, `report` ni en expresiones (104, 121 o 122, con «es un campo oculto» cuando el motor lo sabe). Un `fixed` (discriminador) siempre debe quedar expuesto. Excepción: `protected` sobre una columna oculta (típicamente heredado) no es error: no hace nada.
- **Herencia (§9):**
  - `hide` **se une**: lo que oculta un ancestro queda oculto en todos sus descendientes;
  - `expose` del descendiente **sustituye** al `expose` del ancestro (el más cercano gana; puede ampliar o reducir la lista);
  - un descendiente **no puede volver a mostrar** lo que un ancestro ocultó con `hide`: nombrarlo en su `expose` es **113**. (El descendiente sí puede ocultar con `hide` algo que el `expose` del ancestro mostraba);
  - en una `part` o `collection` que el descendiente vuelve a declarar (el bloque del descendiente reemplaza al del ancestro), los `hide` del bloque del ancestro se conservan y se aplican al nuevo bloque; su `expose` no.
- **Aditivo:** un elemento sin `expose` ni `hide` se comporta exactamente como antes. Lo que sí cambia es que `protected` deja de ser la única forma de no exponer: `protected` sigue viajando al leer y solo impide escribir.

Ejemplo de variante de API sobre el canónico de otro paquete (D97): el canónico no cambia y la API publica solo lo que nombra.

```dkl
element "userext.cliente_api" : "ventas.cliente"
{
	expose "codigo, nombre, rfc, telefono, zona"
	operation "delete" none
}
```

### 3.18 `readonly`: elemento de solo consulta (1.4)

```dkl
element "ventas.existencias" of "existencia" readonly
{
	key "codigo"
}
```

- Solo tiene `read`, `list`, `blank` y operaciones propias `nowrite`. `create`, `update`, `save`, `delete` y las operaciones propias que escriben no existen: **202** (HTTP 404). Sustituye a cuatro `operation … none`.
- **Se hereda y gana**: un descendiente de un elemento `readonly` lo es también, y un elemento `readonly` que hereda de uno que escribe pierde sus operaciones de escritura.
- Declarar en él una operación que escribe: **126** al cargar.
- El `client_meta` lo dice (`readonly: 1`) y los formularios quedan bloqueados.
- No confundir con la política `readonly` de una tabla externa (**215**, ESPEC-externo.md), que es de la base y no del elemento.

### 3.19 `json`: columna de texto con JSON (1.4)

```dkl
@"opciones" json
@"config" as "ajustes" json
```

- La columna es de texto (`string`, `memo`, `mmemo`, `lmemo`, `char`; otra: **105**). En el documento viaja **deserializada** (objeto o lista) y al escribir se **serializa**. Vacío = nulo. Un texto guardado que no es un objeto ni una lista viaja como texto.
- Vale en la raíz, en una referencia, en una parte y en una colección. No se filtra ni se ordena por dentro del JSON, y el mini lenguaje no navega en él.

### 3.20 `protected … on`, `protected … when` y `only` (1.4)

```dkl
protected "serie" on update
protected "precio, descuento" on "update, autorizar"
protected "notas" when "estado" in (2, 3)
protected "partidas" on update when "estado" in (3)

operation "autorizar" when "estado" in (1)
{
	only "notas, referencia"
	set "estado" = 2
}
```

- `on`: protege solo en esas operaciones (una palabra sin comillas, o varias en una cadena). Operación desconocida: **104**.
- `when "campo" in (…)`: protege mientras el valor **guardado** de ese campo de la raíz esté en la lista (admite `null`). Al crear no hay valor guardado: no protege. Con `on` y `when`, deben cumplirse los dos.
- Como todo `protected`, lo que llegue se ignora en silencio; `set`, `compute`, `folio` y los ganchos sí asignan. Se pueden sumar varias líneas sobre el mismo campo: protege cualquiera que se cumpla.
- **Renglones y partes:** uno que todavía no existe cuenta como `create`, aunque la operación del documento sea `update` o `save`. Así `protected "precio" on update` dentro de una colección fija el precio de los renglones guardados y deja capturar el de los nuevos.
- Proteger una **colección** conserva la guardada completa: ni agrega, ni cambia, ni borra renglones.
- `only "a, b"` (dentro de una operación que escribe): la operación acepta **solo** esos miembros de la entrada (campos, referencias, partes o colecciones); los demás se ignoran. La identidad y `sys_recver` se aceptan siempre. Los `input` no se filtran. Un nombre desconocido: **104**; un campo ya protegido: **122**. Herencia: el `only` del descendiente reemplaza al del ancestro.
- El cliente (§14.2) bloquea los controles con las mismas reglas.

### 3.21 `own`: registros propios (1.4)

```dkl
element "crm.oportunidad" of "oportunidad"
{
	own "ivendedor"
}
```

- Dice **qué campo o referencia** (con columna en la raíz) identifica al dueño del registro; uno por elemento (hereda; el descendiente redefine). **Quién ve qué** lo resuelve la función `cfg.owners` (§8.6), que recibe el elemento y la operación y contesta: todos, una lista de dueños o ninguno.
- El resultado se aplica como filtro en `read`, `list`, `update`, `delete`, `save` y operaciones propias: un registro ajeno es **205** (no se revela que existe) y no sale en `list` ni en sus totales. Se aplica también a los informes `of element`.
- **Al crear**, si el campo llega vacío y la función da un dueño (`ctx.value`), se asigna. Si el documento queda con un dueño fuera de la lista: **220**.
- **Sin `cfg.owners`, `own` no filtra** (laboratorio, procesos). El adaptador de V12 sí exige una regla (§12.6).
- `own` es un filtro por usuario, no un privilegio: qué operaciones puede ejecutar sigue siendo `action`.

### 3.22 `attachment`: archivos (1.4)

```dkl
attachment "foto" accept ".png, .jpg, application/pdf" max 5
```

- El campo es de texto (otro tipo: **105**) y guarda la **referencia** del archivo, no el archivo. `accept`: extensiones y tipos MIME separados por comas; `max`: megabytes.
- **Dónde se guarda** lo dice la configuración (§8.6): la función `cfg.attachment` (nube, base, lo que sea) o la carpeta `cfg.attachment_dir`, donde el motor lo guarda como `<elemento>/<campo>/<guid>.<ext>`. Sin ninguna de las dos: **221**.
- **Subir**, de dos maneras: por HTTP, `multipart/form-data` con el archivo en un campo que se llame como el `attachment` y los demás datos en un campo `data` (JSON) o en los campos del formulario (§12.1); o en el JSON, `"foto": {"name": "f.png", "type": "image/png", "content": "<base64>"}`. Un controlador propio deja lo subido en `cfg<"files/foto">: {name, type, path}`. Un `path` que llegue dentro del JSON nunca se abre.
- **En el JSON leído** el campo es texto (la referencia). Al escribir: ausente, o un texto (la referencia que se leyó), conserva el archivo; **`null` lo quita**.
- **Revisión**, antes de la transacción: nombre con extensión, extensión o tipo admitido, tamaño (10 MB sin `max`), archivo no vacío y contenido que corresponda a su extensión (pdf, png, jpg, gif, bmp, webp, zip y documentos de Office); un ejecutable o un script de servidor nunca pasa: **222**.
- **Orden.** El archivo se guarda dentro de la transacción, justo antes de escribir; si algo falla después, se borra. El archivo reemplazado o el de un documento borrado se elimina **después de confirmar**; si no se puede, advertencia **403**. Con `delete logical` se conserva.
- **Descargar:** `GET /<elemento>/<id>/<campo>` (§12.1) o `./<id>/archivo-<campo>/` en CRUD-L; pasa por la autorización y el alcance de `read`, siempre como descarga y con `X-Content-Type-Options: nosniff`.

### 3.23 `where` y el alcance del elemento (1.4)

```dkl
element "ventas.pedido_activo" of "pedido"
{
	where "grupo.region = 'NORTE' or grupo = null"
	where "tipo" in (1, 2)
	operation "list"
	{
		where "activo" = 1
	}
}
```

- **En el elemento**, `where` es un filtro fijo que se aplica a toda operación, igual que `fixed`, pero con una condición cualquiera: `campo = valor`, `campo in (…)` o una expresión que se traduce a SQL (campos, rutas por referencia, comparaciones, `null`, `and`, `or`, `not`, aritmética, `today()`, `user()`, `var()`). Varias líneas se suman con *y*; las del ancestro también.
- **En `operation "list"`**, solo filtra la lista.
- **`sys_deleted` (1.4.3):** `where "sys_deleted" = 0` deja solo los registros sin la marca de borrado (nula o 0), también con `delete physical`; ningún otro valor (**124**). En una expresión se usa como cualquier columna: `where "ifnull(sys_deleted, 0) = 0 and activo = 1"`. Las demás columnas `sys_*` no se admiten (**104**). Con `delete logical` no hace falta.
- **Alcance** = `fixed` + `fixed … in` + `where` + `own` (+ no borrado). Lo que queda fuera **no existe** para el elemento: **205** al leer o modificar.
- **Al crear**, el documento guardado debe quedar dentro; si no, **220** (HTTP 422) y se revierte. Otra operación sí puede sacarlo (cancelar un pedido de una lista de activos): se guarda y se devuelve.
- Al crear, una clave que ya existe **fuera** del alcance sigue siendo **212**: la clave es de la tabla.

### 3.24 `title` y `note`: qué es el elemento (1.6.1)

```dkl
element "logistica.orden" of "ordentraslado" title "Órdenes de traslado"
{
	note "Qué se mueve, en qué unidad y con qué operador. cargar: da salida al inventario y deja la orden en camino; cambia datos."
}
```

- Igual que en `report` y `dashboard`: `title` al final del encabezado (también con `: "padre"`, `readonly` y `abstract`) y `note` en el cuerpo. Los dos son opcionales.
- La `note` dice qué es y, si tiene operaciones propias, qué hace cada una y si cambia datos o solo consulta. Todo elemento se puede consultar, aunque no declare operaciones.
- **No se heredan:** describen a ese elemento, no a sus descendientes.
- El motor no los usa: viajan en la forma canónica (`title`, `note`, solo si se declararon), en `elem.client_meta` y en el índice de DDM de V12.

---

## 4. Expresiones (`compute`, `virtual`, `set`)

Tres construcciones declaran cálculos y asignaciones sin escribir DKL. Su parte derecha es una **expresión** del mini lenguaje del §4.4, escrita como cadena DKL (las cadenas de la expresión van entre comillas **simples**). Un número suelto también vale (`set "estado" = 3`).

### 4.1 `compute`: campo guardado calculado

```dkl
compute "importe" = "round(cantidad * precio, 2)"
compute "total" = "sum(partidas.importe)"
compute "documento" = 4
```

- Aparece en el elemento, en una colección o en una parte; el campo es una columna de esa entidad (nombre expuesto). Inexistente o `sys_*`: **122**.
- Se calcula **al escribir** (`create`, `update`, `save`, operaciones propias y `nowrite`), **después de `init` y antes de escribir**: primero las filas de las colecciones (de lo más profundo hacia arriba), luego las partes y al final la raíz; dentro de cada nivel, en el orden declarado. Así `total = sum(partidas.importe)` ve los importes ya calculados. Los `compute` de una parte se calculan sobre el objeto de la parte.
- **Orden (1.5).** En un mismo nivel, un `compute` no puede usar su propio campo ni el de otro `compute` declarado **después** (todavía no está calculado): el validador da **133** en la línea del que lo usa. Eso cubre los ciclos (`importe = cantidad * precio` con `precio = importe / cantidad`). `previous.` e `input.` no cuentan, y los nombres dentro de `sum`/`count`/`min`/`max`/`avg` son de la colección (que ya se calculó). El cargador no lo exige.
- En `blank` y en el ejemplo de §13 también se calculan, salvo los que usan `next()`.
- El campo queda **protegido**: lo que mande el cliente se ignora y lo que un gancho `init` ponga se sobrescribe. (Si un gancho `pos` lo cambia, aplica la regla del paso 12b del §6.3.)
- Al leer viaja como cualquier columna (lo guardado).
- Herencia: se identifica por nombre del campo; el descendiente redefine.

### 4.2 `virtual`: campo calculado al leer

```dkl
virtual "articulos" int = "count(partidas)"
```

- Campo que **no es columna**. Tipo: uno de DDM (`int`, `decimal`, `string`, `bool`, `date`, `datetime`, `time`).
- Desde 1.7 un `virtual` del primer nivel también se usa por su nombre en `measure`, `where` y `group` de los informes del elemento, y dentro de otro `virtual`: se sustituye por su expresión en el SQL (ESPEC-report-dashboard.md §3.8). Si no se traduce a SQL (agregado de colección, función sin equivalente), el informe que lo usa da 124 al cargar.
- El motor lo calcula **al leer** y lo agrega al JSON, en el mismo orden que `compute` (filas de colecciones, partes, raíz): en `read` (después de armar el documento, antes de `pos`), en `blank` y en `list` **solo si la expresión no usa agregados de colección** (en `list` no hay colecciones; un virtual con `sum`/`count`/… no viaja en `list`). Un `virtual` en el bloque de una parte viaja dentro del objeto de la parte (`domicilio.etiqueta` en `ventas.ddm`).
- También se recalcula en el documento devuelto por una escritura (se relee) y en `nowrite`.
- Nunca se escribe; en la entrada se ignora. Un nombre igual a un campo expuesto: **107**.
- No se puede usar en filtros ni orden de `list` (**303**; provisional).

### 4.3 `set`: asignación declarada en una operación

```dkl
operation "create"
{
	set "folio" = "next(folio, serie)"
	set "estado" = 1
}
operation "cancelar" action "VD14" when "estado" in (1, 2)
{
	set "estado" = 3
}
```

- Solo dentro de un bloque `operation` que escribe o `nowrite` (prototipo: en `read`/`list`/`delete` se acepta sin 111 y no corre; los `set` de `create` sin `next()` también se aplican en `blank`). Campo de la raíz, inexistente o `sys_*`: **122**.
- Se aplica **después de `pre` y antes de `folio` e `init`, dentro de la transacción** (después de comprobar `sys_recver` y resolver referencias), sobre `ctx.doc`, en el orden escrito. Cada `set` ve el resultado de los anteriores.
- Puede asignar campos protegidos (es el modelo, no el cliente).
- Con `when` permite cambios de estado sin ganchos: la compuerta revisa el estado guardado y `set` pone el nuevo.
- Herencia: los `set` de una operación se suman como los ganchos (ancestro primero). Con `replace`, los `set`, `require` y `check` heredados de esa operación se descartan junto con los ganchos (`element.loader.dkh`, desde 1.0.x).

### 4.4 Mini lenguaje

| Elemento | Forma |
|---|---|
| Números | `2`, `0.16`, `-1` |
| Cadenas | entre comillas simples: `'A'` |
| Campos | nombres expuestos de **la misma fila** (en una colección, los de la fila; en una parte, los de la parte; en la raíz, los de la raíz). Una referencia a `EnumModel` es un campo (su `id`). Desde 1.4, también rutas por referencia (`cliente.dias_credito`), `input.<x>` y `previous.<x>` (§4.4.1) |
| Aritmética | `+ - * /`, paréntesis |
| Comparación | `==  !=  <  <=  >  >=` (también `=` y `<>`) |
| Lógicos | `and`, `or`, `not(x)` |
| Agregados de colección | `sum(coleccion.campo)`, `count(coleccion)`, `min(coleccion.campo)`, `max(coleccion.campo)`, `avg(coleccion.campo)`; `coleccion` es una colección del mismo nivel |
| Numéricas | `round(x, n)` (redondeo **comercial**, no bancario), `abs(x)` |
| Condicional | `if(cond, a, b)` |
| Nulos | `ifnull(campo, valor)` |
| Fechas | `now()` (fecha y hora), `today()` (fecha) |
| Diferencia de fechas | `hours(a, b)` = `a − b` en horas, con fracción (minutos y segundos); `days(a, b)` = `a − b` en días de calendario (sin la hora, como `DATEDIFF`). Cada argumento es `now()`, `today()` o un campo `date`/`datetime`, que puede ser una **ruta por referencias** (`prestamo.fecha_salida`). Si falta una de las dos fechas (nula o vacía), el resultado es 0 |
| Consecutivo | `next(campo)` y `next(campo, campo_grupo)` (§4.5) |

- El resultado es número, texto o fecha según la expresión (1.4; hasta 1.3 solo número, un texto literal o un campo de texto). El texto se une con `concat()`, no con `+`.
- Un campo nulo vale 0 en aritmética (provisional); `ifnull` lo hace explícito.
- Agregado sobre una colección vacía o ausente: `sum`/`count` = 0; `min`/`max`/`avg` = 0 (provisional).
- `bool` vale 0/1; una comparación da 0/1.
- No hay funciones definidas por el usuario ni acceso a la base, salvo `next()`.

Gramática:

```ebnf
expr      = o ;
o         = y { "or" y } ;
y         = comp { "and" comp } ;
comp      = suma [ ( "==" | "!=" | "<" | "<=" | ">" | ">=" ) suma ] ;
suma      = prod { ( "+" | "-" ) prod } ;
prod      = unario { ( "*" | "/" ) unario } ;
unario    = [ "-" ] primario ;
primario  = numero | texto | campo | llamada | "(" expr ")" ;
llamada   = funcion "(" [ arg { "," arg } ] ")" ;
arg       = expr | coleccion [ "." campo ] ;
texto     = "'" { caracter } "'" ;
```

**Validación en la carga** (cada expresión): sintaxis, paréntesis, cadenas cerradas, funciones conocidas y su aridad (`round` 2, `if` 3, `next` 1 o 2, `now`/`today` 0, `hours`/`days` 2…) → **120**; un argumento de `hours`/`days` que no es fecha → **120**; nombre de campo o colección desconocido en ese nivel → **121**. Vale para `compute`, `virtual`, `set`, `check`, `default` y `where`.

#### 4.4.1 Lo que agrega 1.4

| Forma | Resultado |
|---|---|
| `user()` | Usuario de la configuración (`cfg.user`, §8.6). Sin `cfg.user`: **219** |
| `var('NOMBRE')`, `var('NOMBRE', omisión)` | Variable del sistema (`cfg.var`). El nombre va entre comillas simples. Toma el tipo de la omisión (número si la omisión es número); sin omisión es texto. Sin función o sin valor: la omisión; si tampoco hay: **219** |
| `null`, `isnull(x)` | Comparar con el literal `null` es prueba de nulo (`vence != null`, `estado = null`); `isnull(x)` es lo mismo. Asignar `null` vacía el campo |
| `input.<nombre>` | Lo que llegó en la petición: un `input` declarado o un campo tal como lo mandó el cliente. Ausente = nulo |
| `previous.<ruta>` | Valor **guardado** antes de la operación (nulo al crear). En una colección, el renglón guardado con el mismo `sys_pk`, `sys_guid` o clave: `cantidad - previous.cantidad` |
| `<referencia>.<campo>`, `<ref>.<ref>.<campo>` | Campo de la referencia, a cualquier profundidad. Debe estar en su lista de campos (`@"icliente" as "cliente" : "codigo, nombre, dias_credito"`); si no: **121**. Sin referencia: nulo |
| `sum(colección, expr[, condición])`; igual `min`, `max`, `avg` | Agregado de una **expresión** por renglón, con condición opcional: `sum(partidas, cantidad * precio, exento = 0)`. Dentro, los nombres son los del renglón. Sigue valiendo `sum(partidas.importe)` |
| `count(colección, condición)` | Renglones que cumplen: `count(partidas, exento = 1)` |
| `concat(a, b, …)` | Une texto y números (un nulo es `''`) |
| `upper(x)`, `lower(x)`, `trim(x)` | De nulo, nulo |
| `padleft(x, n, 'c')`, `padright(x, n, 'c')` | Rellena hasta `n` con un carácter; no recorta: `padleft(numero, 6, '0')` |
| `addDays(fecha, n)` | Fecha desplazada `n` días; conserva la hora si la tiene. De nulo, nulo |
| `if(cond, a, b)` con textos o fechas | Las dos ramas del mismo tipo |

- **Tipos.** Se revisan al cargar: mezclar tipos en las ramas de `if` o `ifnull`, usar un texto literal o una fecha en `+ - * /`, o pasar algo que no es fecha a `addDays`/`days`/`hours` es **120**.
- **Dónde.** `compute`, `set`, `default` por expresión, `check` y `virtual`. En `virtual` no hay petición: `input.` y `previous.` son **120**. `where` admite lo que se puede traducir a SQL (§3.23).
- La división entre cero da 0.
- Una expresión que solo usa lo de 1.3 se evalúa igual que antes.
- **Precedencia:** `not(x)` es función; `and` antes que `or`; las comparaciones no se encadenan.

### 4.5 `next()`: consecutivo

- `next(campo)`: `MAX(campo) + 1` en la tabla de la entidad, filtrado por los `fixed` del elemento (cada `Factura` y `NotaCredito` lleva su propia serie de folios sobre `venta`). Sin filas: 1.
- `next(campo, campo_grupo)`: además, solo las filas con el mismo valor de `campo_grupo` que el documento (`next(folio, serie)` = folio siguiente de esa serie).
- Se evalúa **dentro de la transacción** con `SELECT IFNULL(MAX(…),0) + 1 … FOR UPDATE`: InnoDB bloquea las filas leídas, así que una segunda alta simultánea espera a que la primera confirme (riesgo mitigado; provisional P20). El índice único (`ux_venta_folio`) sigue siendo la última defensa: un duplicado sería error de la base, nunca un folio repetido.
- Válido en `set` y `compute`. En `virtual` no tiene sentido (prototipo: el cargador todavía no lo rechaza con 120). En `blank` y en el ejemplo del §13 no se evalúa; en `nowrite` es solo vista previa (no reserva el número).
- Para folios, preferir la construcción `folio` (§3.13), que además admite prefijo y relleno.

### 4.6 Orden de cálculo en una escritura

`authorize` → `pre` → revisar archivos → **evento `before`** → abrir transacción → `sys_recver` y referencias → **`default`** → **`set`** → **`folio`** (solo al crear) → `init` → **`compute`** (filas de colecciones, luego partes, luego raíz) → **`require`/`check`** de la operación → **`check` de renglón** → `required` → guardar archivos → escribir → `pos` → **evento `within`** → reescribir lo que `pos` o el evento cambiaron → comprobar el alcance (al crear) → confirmar → borrar los archivos reemplazados → releer (**`virtual`**: filas de colecciones, luego partes, luego raíz) → `ext` → **evento `after`**.

---

## 5. Forma del JSON

### 5.1 Documento (`DocVenta` de `pruebas/modelo/ventas.ddm`)

```json
{
  "sys_pk": 1042,
  "sys_guid": "7c1d0c2e5b3a4f6e9a102f4b8e6d1a55",
  "sys_recver": 3,
  "serie": "A",
  "folio": 518,
  "fecha": "2026-12-17T10:30:00",
  "documento": 4,
  "estado": 2,
  "cliente": {
    "sys_pk": 77,
    "sys_guid": "3f0a9b8c7d6e5f4a3b2c1d0e9f8a7b6c",
    "codigo": "C0077",
    "nombre": "Distribuidora del Sur",
    "zona": { "sys_pk": 3, "sys_guid": "0b6e2f1a9c4d4e7f8a1b2c3d4e5f6a7b", "clave": "CEN", "nombre": "Centro" }
  },
  "domicilio": {
    "sys_pk": 310,
    "sys_guid": "5d2a7e9c1b3f4a6d8e0c2b4a6f8d0e1c",
    "sys_recver": 1,
    "calle": "Av. Hidalgo 120",
    "ciudad": "Morelia",
    "cp": "58000",
    "etiqueta": "Morelia"
  },
  "total": 255.0,
  "notas": "Entregar por la mañana",
  "articulos": 1,
  "partidas": [
    {
      "sys_pk": 9001,
      "sys_guid": "a1b2c3d4e5f60718293a4b5c6d7e8f90",
      "sys_recver": 1,
      "producto": { "sys_pk": 15, "sys_guid": "9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b", "codigo": "P015", "descripcion": "Caja de 20 kg" },
      "cantidad": 10,
      "precio": 25.5,
      "importe": 255.0
    }
  ]
}
```

Notas sobre el ejemplo:
- `estado` es `ref:"estadodoc"` (un `EnumModel`): viaja como escalar (P3).
- Toda referencia lleva `sys_pk` y `sys_guid`. `cliente` declara `key "codigo"`: viaja además `codigo` + `nombre`. `zona` no declara clave en ese bloque (clave por omisión `sys_guid`): viaja además `clave, nombre`.
- `domicilio` es parte sin lista de campos: todas sus columnas, más su `virtual "etiqueta"`.
- `partidas` no lleva `iventa` (P15).
- `documento` viaja aunque sea `fixed` en `Factura`.
- `total` (`compute`) viaja como columna guardada; `articulos` (`virtual`) se calcula al leer.

### 5.2 Tipos JSON por tipo DDM

| Tipo DDM | Salida | Entrada aceptada |
|---|---|---|
| `int`, `decimal(p,s)` | número | número (texto numérico: **210**, provisional) |
| `string(n)`, `memo` | cadena | cadena; más larga que `n`: **210** (prototipo) |
| `datetime` | `"2026-12-17T10:30:00"` (ISO, sin zona) | ISO o número DKL `20261217.103000` (P12) |
| `date` | `"2026-12-17"` | ISO o `20261217` |
| `time` | `"10:30:00"` | ISO |
| `bool` | `0` / `1` (P13) | `true`/`false` o `0`/`1` |
| `ref:` | objeto (§3.3) o `null` | objeto con identidad, `null` o número (`sys_pk`) |
| `ref:` a `EnumModel` (directo o por abstractos) | escalar (`id`) (P3) | escalar; no se valida contra el catálogo |
| `enum:`, `list:` | escalar | escalar |
| colección | arreglo de objetos | arreglo |
| parte | objeto o `null` | objeto o `null` |

- `null` en la salida cuando la columna es `NULL`. En la entrada, `null` en una columna `required`: **210**.
- **Campos ajenos** al elemento en la entrada: se ignoran sin advertencia (P8).

### 5.3 Campos `sys_*` (P14)

| Campo | Al leer | Al escribir |
|---|---|---|
| `sys_pk` | viaja | identidad; nunca se escribe |
| `sys_guid` | viaja | se acepta en `create` (y en `save` que crea); si falta, el motor lo genera (32 hex) |
| `sys_recver` | viaja | se compara (§6.4); el motor lo pone en 1 al crear y lo incrementa al actualizar |
| `sys_timestamp`, `sys_dtcreated` | no viajan | los llena el motor (fecha y hora del servidor de base) |
| `sys_deleted` | no viaja | lo usa `delete logical` |
| demás `sys_*` | no viajan | no se tocan (prototipo) |

---

## 6. Operaciones

### 6.1 Operaciones estándar

| Operación | Escribe | Identidad | Devuelve |
|---|---|---|---|
| `create` | sí | no (falla con **212** si una clave completa de la entrada ya existe) | documento releído |
| `read` | no | sí | documento |
| `update` | sí | sí; exige `sys_recver` (P23) | documento releído |
| `delete` | sí | sí | `{"sys_pk": id, "deleted": 1, "deletion": "physical" \| "logical"}` |
| `list` | no | no | `{items, page, size, total}` (§11) |
| `blank` | no | no | documento vacío: escalares `null`, `fixed` aplicado, `set` de `create` sin `next()`, `compute` sin `next()`, `virtual`; referencias y partes `null`, colecciones `[]` |
| `save` | sí | por clave | documento releído (crea si no existe, actualiza si existe) |
| propia | sí, salvo `nowrite` | sí, salvo `nowrite` (sin identidad trabaja sobre un borrador, §6.5) | documento releído (o `ctx.doc` con `nowrite`) |

- `update` es **parcial en escalares**: un campo ausente conserva lo guardado; `ctx.doc` = `previous` + entrada filtrada.
- Los campos `required` de la entidad (no `sys_*`) y las referencias `required` se comprueban **después de `init`, `compute`, `require` y `check`** (justo antes de escribir), en la raíz cuando es nueva y en cada fila nueva de las colecciones (provisional). Falta: **210** («Falta el campo obligatorio 'partidas[0].cantidad'»).

### 6.2 `save`

- Resuelve la identidad por `sys_pk`, `sys_guid` o una clave declarada completa (§3.4.2). Sin ninguna de ellas: **209**. Es explícita y distinta de `create` y `update`: un alta duplicada nunca se vuelve modificación sin pedirlo.
- Si no existe: se comporta como `create` (acepta `sys_guid`; asigna los `folio`). Si existe: como `update`, con `scope` y `newer`, **sin exigir `sys_recver`** (si viene, se compara).
- **Declaraciones de `save` (provisional, E4):** corren solo las declaradas en la operación `save` (su `when`, `action`, `set`, `require`, `check` y ganchos), tanto si crea como si actualiza; las de `create` o `update` **no** se aplican. Lo que debe valer también en `save` se declara en `save` o con construcciones de elemento (`folio`, `compute`, `fixed`, `protected`).
- `ctx.event.operation` es `"save"`; `ctx.previous` nulo indica que crea.

### 6.3 Flujo de una operación que escribe

Lo implementado en `elem.__op_write` (`create`, `update`, `save`, operaciones propias):

| # | Paso | Error posible |
|---|---|---|
| 1 | Ubicar elemento (sin distinguir mayúsculas) y operación en la forma canónica | 201, 202 |
| 2 | Resolver identidad del documento con la entrada sin filtrar (§3.4.2); en `create`, comprobar que ninguna clave completa exista; leer `previous` (fuera de transacción) | 205, 208, 209, 212 |
| 3 | Compuerta `when` contra `previous` | 203 |
| 4 | Filtrar la entrada (quitar `protected`, `sys_*` y campos ajenos; convertir tipos), armar `ctx.doc` (`previous` + entrada, o borrador) e imponer `fixed` | 210 (prototipo: la validación de tipos es parcial) |
| 4b | `save` con `newer`: si lo que llega no es más reciente, termina con la advertencia 402 | — |
| 5 | Autorizar `action` (adaptador, §12.4) | 204 |
| 6 | Correr `pre` | 211, 214 |
| 6b | Revisar los archivos recibidos (§3.22) y avisar el evento `before` (§7.1) (1.4) | 221, 222, 211 |
| 7 | Abrir transacción (si escribe y no hay una abierta) | — |
| 8 | Releer `sys_recver` con `SELECT … FOR UPDATE` y compararlo (obligatorio en `update`) | 206, 210 |
| 9 | Resolver referencias por clave (raíz, partes y filas) | 207, 208 |
| 9a | Aplicar los `default` (raíz, partes y filas) a los campos vacíos con referencia resuelta (§3.15) | — |
| 9b | Aplicar los `set` de la operación (§4.3) | — |
| 9c | Asignar los `folio` (solo al crear y si escribe, §3.13) | — |
| 10 | Correr `init` | 211, 214 → revierte |
| 10b | Calcular los `compute`: filas de colecciones, luego partes, luego raíz (§4.1) | — |
| 10c | Validaciones declaradas: `require` y luego `check` (§3.14), y después los `check` de renglón (§3.14.1); también en `nowrite` | 210 |
| 11 | Comprobar `required` (raíz nueva y filas nuevas) y escribir partes, raíz y colecciones (salvo `nowrite`) | 210 |
| 12 | Correr `pos` y avisar el evento `within` (§7.1) | 211, 214 → revierte |
| 12b | Comparar los escalares no de sistema de la raíz antes y después de `pos`; lo cambiado se reescribe con un `UPDATE` sin subir `sys_recver` (provisional, E3) | — |
| 12c | Al crear: el documento debe quedar en el alcance del elemento (§3.23) (1.4) | 220 → revierte |
| 13 | Confirmar (`commit`) y borrar los archivos reemplazados | 403 como advertencia |
| 14 | Releer el documento (con sus `virtual`) | — |
| 15 | Correr `ext` (ve el documento releído en `eventdata.output`), avisar el evento `after` y devolverlo | 401 como advertencia |

Coincide con V12 (`pre → begin → trabajo → pos → commit → ext`) con `init` añadido. Cualquier error entre 7 y 13 revierte la transacción (si la abrió el motor; si ya había una abierta, no la confirma ni la revierte).

`delete`: identidad y `previous` → `when` → autorizar → `pre` → evento `before` → transacción → `sys_recver` (opcional) → `require` y `check` sobre lo guardado (1.4) → `init` → borrar (lógico: `UPDATE sys_deleted = 1` subiendo `sys_recver`; físico: filas de colecciones de forma recursiva, la raíz y después sus partes) → `pos` → evento `within` → confirmar → borrar archivos → `ext` → evento `after`.

### 6.4 Concurrencia optimista (`sys_recver`)

- En el paso 8 se relee `sys_recver` de la raíz con `SELECT … FOR UPDATE` (la fila queda bloqueada hasta confirmar) y se compara con el de la entrada; distinto: **206**. Cada `UPDATE` sube `sys_recver` en 1.
- `update` **exige** `sys_recver` en la entrada (si falta: **210**). `save`, `delete` y las operaciones propias no lo exigen: si viene se compara, si no, no se comprueba (provisional P23: lo necesitan las importaciones con `save` y las operaciones de estado).
- **Versión nula (1.4):** un `sys_recver` nulo en la base (registros creados fuera del motor) vale **0**: se lee como 0, se compara como 0 y la primera escritura lo deja en 1.
- Las filas de colección suben su `sys_recver` al actualizarse, pero no se comparan.

### 6.5 `nowrite`

Provisional:
- Con identidad: `ctx.doc` = `previous` + entrada filtrada. **Sin identidad: borrador** = `blank` + entrada filtrada; por HTTP, `POST /<elemento>/-/<op>` (§12.1).
- Corren `pre`, resolución de referencias, `set`, `init`, `compute`, `require`/`check`, `pos` y `virtual`, **sin transacción** y sin escribir; ni `folio` ni `ext` corren. Un `next()` en `nowrite` solo es una vista previa (no reserva el número).
- Devuelve `ctx.doc` tal como quedó (no se relee). Es la forma declarativa de «calcular sin guardar»: `operation "calcular" nowrite` sin bloque devuelve importes y totales.

### 6.6 Operaciones de lectura

- `read`: autorizar → `pre` → identidad (`params.id`, `sys_pk` o `params.key`) → consulta (raíz, referencias por unión, partes, colecciones) → `virtual` → `eventdata.output` → `pos` → respuesta.
- `list`: autorizar → `pre` (puede cambiar `params`, p. ej. agregar un filtro) → consulta → `virtual` sin agregados → `pos` (puede cambiar `eventdata.output`) → respuesta. `ctx.doc` y `ctx.previous` son nulos.
- `blank`: `pre` → documento vacío con `fixed`, `set` de `create` sin `next()`, `compute` sin `next()` y `virtual` → `pos` (puede poner valores predeterminados) → respuesta. No pasa por el adaptador de autorización.

---

## 7. Ganchos `pre`, `init`, `pos` y `ext`

| Gancho | Momento | Transacción | Uso típico | Si falla |
|---|---|---|---|---|
| `pre` | Antes de abrir la transacción | Fuera | Validar, rechazar temprano | Error; no se abrió nada |
| `init` | Dentro, antes de escribir | Dentro | Asignar folio, valores que dependen de la base | Se revierte todo; error |
| `pos` | Dentro, después de escribir, antes de confirmar | Dentro | Afectar otras tablas, totales | Se revierte todo; error |
| `ext` | Después de confirmar | Fuera | Avisar, enviar, llamar servicios | El documento queda guardado; éxito con advertencia **401** (P1) |

- Puede haber varias líneas del mismo gancho; corren en el orden escrito.
- **Herencia**: primero los del ancestro (en el orden de la lista de ancestros, recursivamente), luego los del descendiente. Con `replace`, los ganchos de esa operación declarados en el descendiente sustituyen **todos** los heredados de la misma operación (todas las fases), y también sus `set`, `require` y `check`.
- En `read`, `list` y `blank` solo se admiten `pre` y `pos` (P4); `init` o `ext` ahí es error de carga **115**. `delete` admite las cuatro fases.
- «Falla» = la función devuelve `0`/`@false` (**211**), lanza un error (**211**, con el mensaje original dentro del mensaje) o no existe (**214**). Un error lanzado con el formato del motor (`elem.__err(código, mensaje)`) conserva su código (provisional, §8.3).

Ejemplo de orden resuelto para `VentaConGanchos.create` de `pruebas/modelo/ventas.ddm` (hereda de `Factura` → `DocVenta` → `Foliado`):

| Paso | Qué corre | De |
|---|---|---|
| `pre` | `prueba.validar` | `VentaConGanchos` |
| `set` | `folio = next(folio, serie)`, luego `estado = 1` | `Foliado`, `DocVenta` |
| `init` | `prueba.marcar` | `VentaConGanchos` |
| `compute` | `partidas[].importe`, luego `total` | `DocVenta` |
| `pos` | `prueba.registrar` | `VentaConGanchos` |
| `ext` | `prueba.avisar` | `DocVenta` |

### 7.1 Eventos del controlador (1.4)

En un controlador escrito a mano, además de los ganchos del documento, el sistema avisa a **otros** programas que algo pasó (en V12, los oyentes `pre_`, `pos_` y `ext_` de cada acción). Con el motor, eso no se declara elemento por elemento: se configura **una función** (`cfg.events`, §8.6) que el motor llama en **toda operación que escribe**:

| `ctx.event.phase` | Momento | Si devuelve 0 o falla |
|---|---|---|
| `before` | Después de `pre`, antes de la transacción | **211**; no se abrió nada |
| `within` | Después de `pos`, dentro de la transacción | **211**; se revierte todo |
| `after` | Después de `ext`, fuera de la transacción | Advertencia **401** |

- La función recibe el contexto de los ganchos (§8.2) con `ctx.action` (la `action` de la operación, que puede ser `""`). Lo que cambie en `ctx.doc` durante `within` se reescribe, como en `pos`.
- El motor no sabe qué se dispara: eso lo decide la función. Sin `cfg.events`, no pasa nada.

---

## 8. Convención de llamada a DKL

### 8.1 Firma

Toda función invocada desde el modelo recibe **un solo parámetro por referencia**, el contexto:

```dkl
ventas.notificar::&ctx
{
}
```

### 8.2 Contexto

| Campo | Contenido |
|---|---|
| `event` | `{element, operation, phase}` |
| `database` | La conexión (ref); en `init` y `pos`, con la transacción abierta |
| `eventdata/parameters` | `params` de la petición |
| `eventdata/input` | El JSON recibido tal como llegó (sin filtrar); ahí se leen los `input` |
| `eventdata/output` | Lo que se devolverá (en `pos` de `read`/`list`/`blank`, y en `ext`) |
| `doc` | Documento de trabajo con **nombres expuestos**; lo que quede aquí es lo que se guarda |
| `previous` | El documento guardado (nulo en `create` y en `list`) |
| `element` | La forma canónica del elemento |
| `warnings` | Lista de advertencias; la función puede agregar |
| `user` | Usuario de la configuración (`cfg.user`; en V12, `session/idp/user`) |
| `action` | En la llamada al adaptador de autorización y en los eventos (§7.1): la `action` de la operación |
| `value` | Solo en las funciones de configuración (§8.6): donde dejan su respuesta |

### 8.3 Retorno y errores

- Devuelve un número: distinto de cero = sigue; `0`/`@false` = rechaza (**211**).
- **Atención:** una función DKL sin `return` devuelve 0, y eso **rechaza**. Todo gancho debe terminar con `return 1`.
- `do rise_error(código, mensaje)` con un **código HTTP de 400 a 599** es un rechazo de negocio: el motor responde **211** con el **mensaje tal cual** (sin prefijo) y `error.http` = ese código, que es el HTTP de la respuesta (`elem.http_status`, también en el enlace CRUD-L): `do rise_error(409, "La herramienta H1 ya está prestada")` → HTTP 409 con ese texto. Con otro código (una falla, no un rechazo), el mensaje es `El gancho '<función>' falló: {código} …` y el HTTP 422. Para responder un código propio, el gancho llama `do elem.__err(código, mensaje)` (rango 500–999 recomendado; provisional): el motor lo deja pasar con ese código y el endpoint lo responde con HTTP 500 (§12.3).
- En `init`/`pos` la función usa `ctx.database`, que ya trae la transacción: no debe confirmar ni revertir.

### 8.4 Resolución por nombre

- El modelo solo nombra la función (`ext do ventas.notificar`). El motor la invoca **por nombre con `eval`** en el programa que ejecuta el motor.
- La función debe estar declarada (incluida con `#include`) **antes** de llamar a `elem.run`. Si no existe: **214**.
- El nombre lleva el espacio de nombres completo (`ventas.notificar`); recuérdese que `module "desc:espacio"` antepone el espacio a las funciones del bloque.

### 8.5 Ejemplo

Un gancho de negocio real: avisar a otro sistema después de confirmar una factura. Los folios, importes y totales **no** van en ganchos (§4).

```dkl
element "FacturaAvisada" : "Factura"
{
	operation "create"
	{
		ext do ventas.notificar
	}
}
```

Archivo `ganchos.dkh` (ilustrativo; las funciones de prueba reales están en `pruebas/`):

```dkl
#!
module "Ganchos de negocio de ventas"

ventas.notificar::&ctx
{
	ref doc = @@(ctx, "&doc")
	if doc.total > 100000
	{
		new aviso
		{
			@"code": 501
			@"message": "Factura mayor a 100,000: se avisó a crédito y cobranza"
		}
		do list.add(@@(ctx, "&warnings"), aviso)
	}
	return 1
}

ventas.validar_credito::&ctx
{
	ref doc = @@(ctx, "&doc")
	ref cliente = @@(doc, "&cliente")
	if isnull(cliente)
	{
		do rise_error(510, "La venta necesita cliente")
	}
	return 1
}
```

- Una sentencia por línea, sin `;`, `if` sin paréntesis, funciones declaradas antes de usarse, `return 1` al final.
- Asignar en el documento: `doc.campo := x` o `ctx<"doc/campo">: x`.
- En `ext` el documento ya está guardado: un error ahí solo produce la advertencia 401.

### 8.6 Funciones de la configuración (1.4)

Lo que depende del sistema se conecta en `cfg` con el **nombre de una función** DKL. Todas reciben `&ctx` (el contexto del §8.2 más lo de la tabla), devuelven 1 o 0 y dejan su respuesta en `ctx.value`, salvo que se diga otra cosa. Deben estar declaradas antes de `elem.run`; si no existen: **214**.

| `cfg.` | La usa | Recibe además | Responde | Sin configurar |
|---|---|---|---|---|
| `authorize` | `action` (§12.4) | `action` | 1 = permitido; 0 = **204** | Todo se permite |
| `user` | `user()` | — | `ctx.value` = usuario. También se puede dar el **usuario como texto**; para que sea función, el nombre termina en `()`: `cfg<"user">: "app.usuario()"` | `user()` es **219** |
| `var` | `var('X', omisión)` | `name` | `ctx.value`; 0 = no existe | La omisión; sin ella, **219** |
| `mask` | `folio … mask` | `mask`, `field`, `column`, `table`, `group`, `doc` | `ctx.value` = folio | **219** |
| `owners` | `own` (§3.21) | `event.element`, `event.operation`, `field` | `ctx.all = 1` (todos) o `ctx.owners` (lista), y `ctx.value` = dueño de lo que se crea; 0 = no ve nada | `own` no filtra |
| `events` | §7.1 | `event.phase`, `action` | 1 = sigue | Nada |
| `attachment` | `attachment` (§3.22) | `event.phase` = `save`, `open` o `delete`; `field`; `file` = `{name, ext, type, size, bytes}` | En `save`, `ctx.value` = referencia; en `open`, `ctx.file` con `bytes` o `path` | `attachment_dir` |
| `attachment_dir` | `attachment` | — | No es función: carpeta donde el motor guarda y lee | **221** |

```dkl
app.usuario::&ctx
{
	ctx<"value">: @usuario_actual
	return 1
}

app.duenos::&ctx
{
	if @es_gerente
	{
		ctx<"all">: 1
		return 1
	}
	ref l = list.create()
	do list.addnum(l, @mi_id)
	ctx<"owners*">: l
	ctx<"value">: @mi_id
	return 1
}

ref cfg = elem.config("lab@app", "modelo/app.ddm", "")
cfg<"user">: "app.usuario()"
cfg<"owners">: "app.duenos"
cfg<"attachment_dir">: "/var/app/archivos"
```

- `cfg.owners` se consulta una vez por ejecución y elemento.
- El resultado de un informe en caché se separa por usuario, dueños y variables cuando el informe los usa.
- **Privilegio por instancia:** no existe. `cfg.authorize` decide por operación; qué registros se alcanzan se resuelve con `where` y `own`.

---

## 9. Herencia

### 9.1 Reglas (diseño §3.10 con P7)

| Qué | Regla |
|---|---|
| Entidad raíz (`of`) | La propia; si no hay, la del **último** ancestro que la tenga |
| Listas (`protected`, campos de una referencia) | Se unen (los `protected` de los bloques de colección y parte, igual) |
| `hide` | Se une: lo que oculta un ancestro queda oculto (también en el bloque de una parte o colección que el descendiente redeclara) |
| `expose` | El del descendiente sustituye al del ancestro. Nombrar algo que un ancestro ocultó con `hide`: **113** (§3.17) |
| Claves (`key`) | Se unen, ancestros primero, sin repetir (provisional) |
| Alias, referencias, partes, colecciones, entradas, `fixed`, `compute`, `virtual` | Se identifican por nombre expuesto; el descendiente completa o redefine |
| `where` y `check` de renglón (1.4) | Se suman, ancestro primero |
| `own`, `attachment`, `only` (1.4) | `own`: el del descendiente reemplaza; `attachment`: por campo; `only`: por operación, el del descendiente reemplaza |
| `readonly` (1.4) | Si lo es el elemento o cualquier ancestro, lo es el resultado |
| `set`, `require` y `check` de una misma operación | Se suman: ancestro primero; `replace` los sustituye (como a los ganchos) |
| `folio` | Se identifica por nombre del campo; el descendiente redefine |
| `delete` | Gana el más cercano |
| Operación: `action`, `when`, modo | Se identifican por nombre de operación; lo que el descendiente declara reemplaza |
| Ganchos de una misma operación | Ancestro primero, luego descendiente; `replace` los sustituye |
| Quitar una operación | `operation "x" none` |
| Conflicto entre ancestros | Gana el **último** de la lista |
| Ancestro repetido (diamante) | Se aplica una sola vez, en su primera aparición (provisional) |

### 9.2 Resolución determinista

1. Se linealiza: para cada ancestro, en el orden de la lista, se resuelve primero él (recursivamente); al final, el propio elemento.
2. Se aplican las piezas en ese orden con las reglas del §9.1.
3. Cada pieza resuelta registra su **procedencia** en `from` (nombre del elemento que la declaró); en los ganchos, por función.
4. La validación contra la entidad (§3) se hace sobre la forma resuelta de cada elemento **concreto**; los abstractos sin `of` solo se validan a través de sus descendientes.

---

## 10. Capa de consultas independiente del motor de base de datos

### 10.1 Principio

El motor **no escribe SQL**: arma una **consulta abstracta** (JSON) desde la forma canónica, y la capa (`src/element.query.dkh`) la traduce al dialecto del motor de base de la conexión. Los valores siempre viajan como parámetros enlazados; los identificadores salen de la forma canónica (nunca del cliente) y pasan por `q.ident`.

### 10.2 Consulta abstracta

```json
{"from": {"table": "venta", "alias": "t0"},
 "select": [{"expr": {"col": "t0.folio"}, "as": "folio", "type": "int"}],
 "joins": [{"table": "cliente", "alias": "t1", "on": ["t0.icliente", "t1.sys_pk"], "left": 1}],
 "where": [{"col": "t0.documento", "op": "=", "param": "p1"}],
 "order": [{"col": "t0.fecha", "dir": "desc"}], "limit": 20, "offset": 0}
```

- `where` es una conjunción (AND) de condiciones con los operadores del §11.
- `type` indica la conversión de salida (`elem.q.out`).

### 10.3 Funciones por motor

| Función (`src/element.query.dkh`) | Qué produce | MySQL | SQL Server | PostgreSQL | Firebird |
|---|---|---|---|---|---|
| `elem.q.ident` | Identificador citado | `` `venta` `` | `[venta]` | `"venta"` (minúsculas) | `"VENTA"` (mayúsculas) |
| `elem.q.as` / `elem.q.alias` | Alias de una columna de resultado, tal cual (`alias`: sin comillas en MySQL) | `` `a0` `` / `a0` | `[a0]` | `"a0"` | `"a0"` |
| `elem.q.select` | `SELECT … FROM … JOIN … WHERE … ORDER BY …` y paginación | `LIMIT n OFFSET m` | `OFFSET m ROWS FETCH NEXT n ROWS ONLY` (con `ORDER BY`) | `LIMIT n OFFSET m`; nulos primero en `ASC` | `OFFSET m ROWS FETCH NEXT n ROWS ONLY` |
| `lock` de `select` / `elem.q.lock_value` | Bloqueo de fila | `FOR UPDATE` | `WITH (UPDLOCK, ROWLOCK)` | `FOR UPDATE` | `WITH LOCK` |
| `elem.q.count` | `SELECT COUNT(*)` con el mismo `FROM/JOIN/WHERE` | | | | |
| `elem.q.insert` / `elem.q.update` / `elem.q.delete` | Escritura con parámetros (`update` sube `sys_recver` si se le indica) | `IFNULL` | `COALESCE` | `COALESCE`; `CAST(@p AS tipo)` | `COALESCE` |
| `elem.q.insert_returns` / `elem.q.insert_id` | Alta que devuelve el autonumérico | 0 (usa `last_id`) | `OUTPUT INSERTED.pk` | `RETURNING pk` | `RETURNING pk` |
| `elem.q.last_id` | Último autonumérico (consulta aparte) | `LAST_INSERT_ID()` | `SCOPE_IDENTITY()` | — | — |
| `elem.q.new_guid` | Guid de 32 caracteres | `REPLACE(UUID(),'-','')` | `NEWID()` | `gen_random_uuid()` | `GEN_UUID()` |
| `elem.q.now` / `elem.q.now_text` | Fecha y hora del servidor | `NOW()` | `GETDATE()` | `LOCALTIMESTAMP` | `LOCALTIMESTAMP` |
| `elem.q.out(tipo, expr)` | Fechas a ISO, bool a número | `DATE_FORMAT` | `CONVERT(…,126/23/108)` | `to_char` | `CAST … AS VARCHAR` |
| `elem.q.text` | Expresión como texto (llaves de grupos) | `CAST(x AS CHAR)` | `NVARCHAR(4000)` | `VARCHAR` | `VARCHAR(255)` |
| `elem.q.period` / `period_range` / `period_prev` | Periodos (semana desde el lunes) y rangos | `DATE_FORMAT`, `CURDATE` | `CONVERT`, `DATEADD`, `EOMONTH` | `to_char`, `date_trunc` | `EXTRACT`, `DATEADD` |
| `elem.q.fn` | Funciones de medidas (`if, ifnull, isnull, round, abs, datediff, today, year, month`) | igual que en el `.ddm` | `CASE`, `COALESCE`, `DATEDIFF(DAY,…)` | `CASE`, `COALESCE`, resta de fechas, `EXTRACT` | `CASE`, `COALESCE`, `DATEDIFF(DAY,…)`, `EXTRACT` |
| `like` / `starts` | Contiene / empieza con, sin distinguir mayúsculas | `LIKE CONCAT(…)` | `LIKE '%' + @p + '%'` | `ILIKE '%' \|\| @p \|\| '%'` | `UPPER(col) LIKE UPPER(@p) \|\| '%'` |
| `elem.q.param` / `strparam` / `dateparam` | Parámetro tipado por la columna | `@p` | `@p` | `CAST(@p AS tipo)` | `@p` (`CAST` solo donde el servidor no deduce el tipo) |
| `elem.q.next` | Consecutivo numérico (`next()`, `folio`) | `IFNULL(MAX(col),0)+1 … FOR UPDATE` | `… WITH (UPDLOCK, HOLDLOCK)` | subconsulta `… FOR UPDATE` | sin bloqueo (lo cuida el índice único) |
| `elem.q.next_prefixed` | Consecutivo de texto con prefijo | `CAST(SUBSTRING(col, n+1) AS UNSIGNED)` | `TRY_CAST(… AS BIGINT)` | dígitos con `regexp_replace` | `CAST(… AS BIGINT)` |

Los tipos de las columnas (para `CAST` de parámetros en PostgreSQL) salen del registro `elem.q.tables`, que fija `elem.run` con las entidades del modelo. Lo que se genera para MySQL es exactamente lo del prototipo (comprobado con la traza de todo el SQL de `pruebas.dkl` y `api.dkl`). En los motores distintos de MySQL, `list` agrega `sys_pk` al final del orden como desempate (paginación estable).

### 10.4 Motores

| Motor (nombre de Devkron) | Estado |
|---|---|
| `MY_SQL` | Implementado |
| `SQL_SERVER`, `POSTGRE_SQL`, `FB_SQL` | Implementados (2026-12-19; SQL Server 2022, PostgreSQL 17, Firebird 4.0.5) |
| otro | **301** |

El motor se elige con `cfg.engine`. Pruebas por motor: `pruebas/motores/correr-motores.sh`.

Motores implementados: `MY_SQL`, `SQL_SERVER`, `POSTGRE_SQL` y `FB_SQL` (Firebird 4 o posterior). Para agregar otro: implementar en `element.query.dkh` las funciones de la tabla del §10.3 para ese motor y agregarlo a `elem.q.__check` (que responde 301 a cualquier motor fuera de esos cuatro). El motor se elige con `cfg.engine`. No hace falta tocar el cargador ni las operaciones.

---

## 11. Listado

### 11.1 Parámetros

```json
{"filter": [{"field": "cliente.codigo", "op": "=", "value": "C001"},
            {"field": "estado", "op": "in", "value": [1, 2]}],
 "order": [{"field": "fecha", "dir": "desc"}],
 "page": 1, "size": 20,
 "fields": ["folio", "cliente.nombre"]}
```

| Parámetro | Detalle |
|---|---|
| `filter` | Lista de condiciones (AND). `field` con **ruta de puntos** sobre referencias declaradas (`cliente.zona.nombre`). **Filtro «o»:** varias rutas separadas por `\|` (`"clave\|nombre"`) = la misma condición (operador y valor) sobre cualquiera de ellas, entre paréntesis: `(clave LIKE … OR nombre LIKE …)`. Cada ruta se valida (**303**) |
| `op` | `=`, `!=`, `<`, `<=`, `>`, `>=`, `like` (contiene), `starts` (empieza con), `in` (lista), `null`, `notnull` (sin `value`). Otro: **302** |
| `order` | Lista de `{field, dir}`; `dir` = `asc` (por omisión) o `desc` |
| `page`, `size` | Página desde 1; tamaño por omisión 50, máximo 500 (provisional, E13) |
| `fields` | Campos a devolver; si falta, todos los escalares y referencias del primer nivel con sus campos declarados. Solo se unen las referencias que aparecen en `fields`, `filter` u `order` |

- Campo de filtro, orden o `fields` desconocido (o una colección): **303**.
- Siempre se aplican `fixed` y, con `delete logical`, `sys_deleted = 0`.
- `like` y `starts` usan `LIKE CONCAT('%', valor, '%')` y `LIKE CONCAT(valor, '%')` con el valor enlazado. (prototipo: `%` y `_` del valor todavía no se escapan: actúan como comodines.)
- El orden por omisión lo declara el elemento con `order` (§11.4).
- Por HTTP (§12.1), además de `filter`/`order` en JSON: `?f.campo=valor` (en el enlace CRUD-L, `?f.clave|nombre__like=tor` es el filtro «o») (igualdad, se suman con AND), `?sort=campo,-otro` (`-` = descendente) y `?fields=a,b.c` (lista separada por comas).

### 11.2 Respuesta

```json
{"items": [{"sys_pk": 1042, "folio": 518, "cliente": {"sys_pk": 77, "nombre": "Distribuidora del Sur"}}],
 "page": 1, "size": 20, "total": 57}
```

Las colecciones no viajan en `list`. `sys_pk` viaja siempre en cada fila y en cada referencia.

### 11.3 `summary`: totales declarados

```dkl
element "venta" of "vt2_venta"
{
	summary "ventas" = "count()"
	summary "total" = "sum(total)"
}
```

- Solo en el elemento (en otro lugar: **111**). La expresión es `sum`, `count`, `min`, `max` o `avg` de **un** campo (`count()` sin campo cuenta documentos); otra forma: **124** al cargar. El campo puede ser una ruta de listado (`cliente.limite`); si no existe: **303** al listar.
- `list` agrega `"summary": {"ventas": 3, "total": 1890.8}` a la respuesta, calculado en SQL **sobre todo el filtro** (mismo `WHERE` que `total`, sin página ni orden). Sin filas: 0. Sin `summary` declarado, la respuesta no trae el campo.
- **`count(campo = valor)`** cuenta los renglones donde el campo vale eso (`summary "danadas" = "count(condicion = 2)"`; el valor es un número o `'texto'`, enlazado como parámetro). Solo `count` admite esta forma (**124**).

**Totales agrupados: `summary … by "<ruta>"`** (tarea 20261217-0610):

```dkl
element "responsabilidad" of "hmc2_dprestamo"
{
	summary "piezas" = "count()" by "prestamo.mecanico"
	summary "cargo" = "sum(cargo)" by "prestamo.mecanico"
}
```

- `by` es una **ruta de listado** (un campo, `producto.codigo`, o una referencia, `prestamo.mecanico`). Un nombre simple que no es campo ni referencia: **104** al cargar; una ruta desconocida: **303** al listar.
- `list` agrega `"groups": {"<ruta>": [{"key": …, "<summary>": …}, …]}`: un renglón por valor distinto, con el mismo `WHERE` que `total`. `key` es el valor del campo, o, si la ruta es una referencia, un objeto con su identidad y sus campos declarados (`{"sys_pk": 3, "clave": "M1", "nombre": "Juan"}`). Orden: por el primer campo declarado de la referencia (o por el valor del campo), ascendente.
- Los `summary` con `by` también se suman en `summary` (total general). Varios `summary` con el mismo `by` forman un solo grupo; con `by` distintos, un grupo por ruta.
- Las uniones que necesitan `by` y el campo del `summary` se agregan aunque la petición acote `fields`.

### 11.4 `order`: orden por omisión

```dkl
element "fuera" of "hmc2_dprestamo"
{
	order "prestamo.fecha_salida"
}
```

- Solo en el elemento (en otro lugar: **111**). Lista de rutas de listado separadas por coma; `-` delante = descendente (`order "-total, folio"`), como `?sort=`.
- Se usa en `list` **solo si la petición no trae `order`** (ni `sort`); la petición siempre gana. Una ruta desconocida: **303** al listar.

### 11.5 Informes y tableros

Desde dkl-ddm 1.3 (D107 y D108) `report` y `dashboard` son modelos de vista al nivel de `model`, fuera de `element`: [ESPEC-report-dashboard.md](ESPEC-report-dashboard.md). Esa especificación reemplaza las antiguas §11.5–§11.7 (informe dentro del elemento, `filter`, `compare` y `kpi … measure … compare`). Lo que se conservó del informe (medidas, grupos por periodo con subtotales, `where`, `order`, `limit`, `note`) se describe ahí. `summary` y `order` de la lista (§11.3, §11.4) no cambian.

---

## 12. Endpoint CRUD-L automático

`elem.api.handle(cfg)` (`src/element.api.dkh`) atiende la petición HTTP actual con la configuración del motor. Un programa del sitio (por ejemplo `api.dkl`) incluye el motor y las funciones de los ganchos y llama `elem.api.handle(cfg)`; el sitio enruta con `_protected/routes.map`:

```text
/api/{element} > /api.dkl
/api/{element}/{id} > /api.dkl
/api/{element}/{id}/{op} > /api.dkl
```

- Los parámetros de ruta llegan en `request/get` (`element`, `id`, `op`). El enrutador de Devkron los entrega **en minúsculas**, así que el nombre del elemento en la ruta **no distingue mayúsculas** (P24): `/api/factura` atiende `Factura`; el motor ejecuta con el nombre canónico.
- `cfg.elements` (lista separada por comas, sin distinguir mayúsculas) limita los elementos expuestos; uno que no esté responde **404** con el código 201. `""` = todos. Un elemento que no existe en el modelo también es 404 (hasta 1.3 era 500).

### 12.1 Rutas

| Método y ruta | Operación | Identidad / cuerpo |
|---|---|---|
| `GET /<e>` | `list` | `filter`, `order` como JSON en la consulta, o `f.campo=valor` y `sort=campo,-otro`; `page`, `size` números; `fields=a,b.c` (§11) |
| `GET /<e>/blank` | `blank` | — |
| `GET /<e>/sample` | viewmodel de ejemplo (§13) | — |
| `GET /<e>/key?campo=valor[&otro=valor]` | `read` por clave declarada | los parámetros de la consulta forman `params.key` |
| `GET /<e>/<id>` | `read` | `id` = `sys_pk` |
| `GET /<e>/<id>/<campo>` | archivo de un `attachment` (1.4, §3.22) | descarga |
| `POST /<e>` | `create` | cuerpo = documento |
| `PUT /<e>` | `save` | cuerpo = documento con su clave (o `sys_guid`/`sys_pk`) |
| `PUT /<e>/<id>` | `update` | cuerpo = documento con `sys_recver` (obligatorio, P23) |
| `DELETE /<e>/<id>` | `delete` | `sys_recver` en el cuerpo (opcional) |
| `POST /<e>/<id>/<op>` | operación propia | cuerpo = entrada |
| `POST /<e>/-/<op>` | operación `nowrite` sin documento (borrador, §6.5) | cuerpo = entrada |
| `GET /_report/<informe>` | informe (dkl-ddm 1.3) | `p.<param>=valor` o `params=<json>` ([ESPEC-report-dashboard.md](ESPEC-report-dashboard.md) §9.5) |
| `POST /_report` | informe dado como JSON | `{"report": {…}, "params": {…}}` |
| `GET /_dashboard/<tablero>` | plan del tablero | `period=…` |
| `GET /_dashboard/<tablero>/<kpi>` | valor de un indicador | `period=…` |

En cualquier `GET`, `formato=xml` responde el XML de vocabulario cerrado (ESPEC-report-dashboard.md §6; con `muestra=1`, XML de muestra para diseñar).

**Archivos (1.4):** `POST`, `PUT` y las operaciones propias aceptan `multipart/form-data`: cada archivo en un campo que se llame como el `attachment`, y los datos en un campo `data` con el JSON o en los campos del formulario.

`blank`, `sample` y `key` (en `GET`) y `-` (en `POST`) son segmentos reservados (provisional, E14); cualquier otro segmento de `GET`, `PUT` o `DELETE` se toma como número (`sys_pk`). `POST /<e>/<id>` sin operación es `create`. Otro método: **405** con el código 202.

### 12.2 Sobre de respuesta

```json
{"ok": 1, "data": { … }, "warnings": [{"code": 401, "message": "…"}]}
{"ok": 0, "error": {"code": 206, "message": "El documento cambió desde que se leyó (sys_recver 1, guardado 2)"}, "warnings": []}
```

Es el mismo resultado de `elem.run`, como `application/json;charset=utf-8`.

### 12.3 Códigos HTTP

`elem.http_status(res)`:

| Resultado | HTTP |
|---|---|
| `ok: 1` (incluso con advertencias 401/402) | 200 |
| 201, 202, 205 | 404 |
| 203, 206, 212 | 409 |
| 204 | 403 |
| 207, 208, 210, 211, 217, 220, 222 | 422 |
| 209, 302, 303 | 400 |
| Cualquier otro (errores de carga 1xx, 214, 219, 221, 223, 301, códigos propios de ganchos, errores no previstos) | 500 |

### 12.4 Privilegios

- El núcleo no interpreta `action`: antes de `pre` llama a la función de autorización de la configuración (`cfg.authorize`, por nombre) con el contexto, que trae `ctx.action` con la acción de la operación. Si devuelve 0: **204** (si lanza un error, 211 como cualquier gancho). Sin función configurada, todo se permite (laboratorio). Se llama en todas las operaciones salvo `blank` y `sample`.
- Adaptador V12 (`elem.v12.authorize`, `src/element.v12.dkh`): sin `action`, permite; con `action`, llama `dbr.apps.action.grant(action)` (la acción es el privilegio de V12) y, si lanza, atrapa el error y devuelve 0 (204). Probado en un sitio V12 de laboratorio (`pruebas/v12/`).
- Las operaciones sin `action` declarada no se comprueban; un adaptador puede exigir una acción por omisión por operación (prototipo: el de V12 no lo hace).
- Concurrencia: igual que V12, `sys_recver` viaja en la lectura y el formulario lo devuelve al actualizar (§6.4).

### 12.5 Enlace CRUD-L de V12 (`element.crudl.dkh`, `element.v12.entry.dkh`)

Para un paquete V12 hecho con elementos: las rutas son las de CRUD-L (`/!/<paquete>/<entidad>/…`, `routes.json`), la conexión es la de la sesión del usuario (la que abre CRUD-L con `dbr.alter_id`) y los privilegios son las acciones declaradas (`elem.v12.authorize`, §12.4). El paquete no escribe plomería:

```dkl
// entry-point.dkl
#include "dkli.dkh"
#!
module "ventas2: punto de entrada CRUD-L"
{
	@base_path = "ventas2"
	@elem_models = "_install/ddm/ventas2.ddm, venta/venta.ddm"   // relativas a la carpeta del paquete
	#include "_elem/element.v12.entry.dkh"                       // al final: atiende la petición
}

// venta/controller.dk (carpeta de la entidad en routes.json)
#include "dkli.dkh"
#!
module "venta"
{
	do elem.crudl.bind("venta")     // @elem_name, @list_view = venta$lista, @form_view = venta$documento y punteros
}
```

`element.v12.entry.dkh` incluye `functions`, `serialize`, `dbr`, `text`, `crudl/crudl.dk`, `dbr.apps.dkl`, `dbr.security.dkl`, el motor, el adaptador y el enlace; sin sesión manda a `webshell/lost.dk`; configura CRUD-L (vistas `.jsnwm`, `_new`, `access_privilege` por `ws`) e incluye `crudl/controller.dkl`. El motor (`src/*.dkh` y `src/element.client.js`) viaja en el paquete, en `_elem/`.

| Petición (relativa a `/!/<paquete>/<entidad>/`) | Qué hace |
|---|---|
| `GET ./` | `list`: filtros `f.<campo>[__gte\|__lte\|__gt\|__lt\|__ne\|__like\|__starts]=valor` (rutas con punto: `f.cliente.codigo`), `page`, `size` (100), `order=campo[:desc]` |
| `GET ./?_view=buscar-<elemento>` | arreglo JSON de registros (`items` de `list` de ese elemento, `size` 50) para `input-key` (`data-source`) |
| `GET ./?_view=lista-<elemento>` | `list` de otro elemento (catálogos) |
| `GET ./<id>/archivo-<campo>/` | archivo de un `attachment` (1.4). Para subirlo, `<input type="file" name="<campo>">` en un formulario con `enctype="multipart/form-data"` |
| `GET ./?_view=meta` | descripción del elemento para el cliente (`elem.client_meta`, §14.2) |
| `GET ./?_view=informe-<nombre>` | Informe (`report`, ESPEC-report-dashboard.md): página mínima con sus parámetros (`p.<param>.from`/`.to`, `p.<param>`), totales, impresión y CSV; `&formato=json\|csv` sin plantilla |
| `GET ./?_view=tablero-<nombre>` | Tablero (`dashboard`): plan, indicadores (`elem.kpi`), gráficas y tablas con el periodo del tablero (`period.from`/`period.to`); `&formato=json` (plan, resultados y valores) |
| `GET ./?_view=chart.js` | Chart.js 4.4.6 que lleva el motor (`_elem/chart.umd.min.js`) |
| `GET ./?_view=client.js` | `element.client.js` + `ElementClient.register(<descripción>)`, como `application/javascript` |
| `GET ./<id>/`, `GET ./_new/` | `read`, `blank` |
| `POST ./_new/`, `POST ./<id>/` | `create`, `update` (CRUD-L trata el POST con HTML como PATCH) |
| `POST ./<id>/<operación>/` | operación propia (CRUD-L la entrega en `_view`) |
| `DELETE ./<id>/` | `delete` (también `POST ./<id>/delete/`, como operación propia). Desde un formulario HTML, al borrar redirige a la lista del elemento (`./`), salvo que la petición traiga `---from_url` |

- **Referencia como cadena:** en la entrada, `"producto": "P001"` equivale a `{"producto": {"codigo": "P001"}}` cuando la referencia tiene una clave declarada de un solo campo (`""` = sin referencia); un número sigue siendo el `sys_pk`. `read` la sigue entregando como objeto.
- **Formularios planos:** `cliente.codigo=C1` → `{"cliente":{"codigo":"C1"}}`; `renglones.<fila>.producto.codigo=P7` → fila de la colección (fila = número o `n<número>`, en orden de aparición). Una fila cuya referencia llega toda vacía se descarta (borrar el código quita el renglón). En `create`, los escalares vacíos de la raíz no viajan.
- **Respuesta:** con `Accept: text/html`, la vista recibe `data` en `output`, y un error va por `rise_error(<HTTP>, "(<código>) <mensaje>")` (§12.3) a la vista de error o al formulario; sin HTML, el sobre `{ok, data|error}` con el estado HTTP.
- Probado en un sitio V12 de laboratorio con `ventas2` (2026-12-17).

### 12.6 Adaptador de V12 (`src/element.v12.dkh`, 1.4)

`elem.v12.setup(cfg)` conecta las funciones del §8.6; lo llaman `elem.v12.config` y el enlace CRUD-L (este, solo si el programa incluye `element.v12.dkh`), así que un paquete no escribe nada. Un sitio con `ddm-element.dkh` y `element.crudl.dkh`, sin el adaptador, pone sus funciones en `@elem_cfg` después de `elem.crudl.bind`.

| `cfg.` | En V12 |
|---|---|
| `authorize` | `dbr.apps.action.grant(action)` |
| `user` | Nombre del usuario de la sesión |
| `var` | `dbr.vars` (variables del sistema y del paquete). Además, `var('user.pk')` (llave de `tuser`), `var('user.uid')`, `var('user.name')` y `var('user.ids')` |
| `mask` | Autocódigo: `folio "referencia" mask "PED-|0000"`. Sin `|`, el texto es el nombre de la variable de V12 que guarda la máscara (1.4.3): `folio "codigo" mask "FXCA047" optional` (si no existe o está vacía, `|0000`). Una máscara con parte variable (`@Linea`) da **219**: esa se forma con un gancho |
| `events` | Los oyentes registrados para la `action` de la operación: `pre_<acción>` antes de la transacción, `pos_<acción>` dentro y `ext_<acción>` al final. Reciben la salida con los nombres expuestos y también con los de columna; lo que un `pos_` cambie en ella vuelve al documento. Operación sin `action`: no hay eventos. Los enciende `element.v12.entry.dkh`; se apagan con `@elem_events = 0` en el punto de entrada (un paquete que los dispara por su cuenta en ganchos). Un programa que usa `elem.v12.config` o `element.crudl.dkh` sin ese punto de entrada (por ejemplo, un sitio con base propia) no los tiene, salvo que defina `@elem_events = 1` e incluya `dbr.apps.dkl` y `dbr.events.dkl` |
| `owners` | La regla de `@elem_owners` (abajo). `own` sin regla es **219**: no se adivina quién ve qué |
| `attachment_dir` | `@elem_attachment_dir` del punto de entrada |

```dkl
@elem_owners = "{\"crm.oportunidad\": {\"all\": \"CRM9\", \"sql\": \"SELECT sys_pk FROM vendedor WHERE iuser = @iuser\"}, \"*\": {\"sql\": \"SELECT @iuser\"}}"
```

- Por elemento (o `*` para los demás): `all` = acción con la que se ve todo; `sql` = consulta cuya primera columna son los dueños que alcanza el usuario. Recibe `@iuser` (llave de `tuser`), `@uid` y `@user`.
- **Paquetes que ya declaraban elementos con `action`:** desde 1.4 sus oyentes `pre_/pos_/ext_` se disparan solos. Si el paquete ya los disparaba en un gancho, quitar el gancho o poner `@elem_events = 0`, para no avisar dos veces.

---

## 13. Generador de `viewmodel` de ejemplo

Para Websencia 2 en modo diseño (`../websencia/ESPEC.md` §1: `viewmodel[<vista>]`). Se pide con `GET /<elemento>/sample` o desde DKL con `elem.sample(&E)` (documento) y `elem.sample_viewmodel(&S, nombre)`, que devuelve **un viewmodel por vista con la forma de CRUD-L** (lo que la vista recibe en `@crud_context`):

```json
{"documento": {"output": {"sys_pk": 1, "sys_guid": "ae3d…483a", "folio": "V2-000001", "renglones": [{"sys_guid": "44ed…89e5", …}], …},
               "parameters": {"_entities_type": "venta", "_entity_id": "1", "_operation": "read"}},
 "lista": {"output": {"items": [ …3 documentos sin colecciones… ], "page": 1, "size": 50, "total": 3,
                      "summary": {"ventas": 3, "total": 3312.96}},
           "parameters": {"_entities_type": "venta", "_operation": "list", "page": "1"}}}
```

- **Misma forma que `read`**: mismos campos, alias, referencias anidadas, partes y colecciones.
- **Determinista**: el mismo elemento produce el mismo JSON (sirve para pruebas y capturas).
- **Datos ficticios coherentes con el tipo y el nombre del campo:**

| Caso | Valor |
|---|---|
| `sys_pk` | 1, 2, 3… por entidad |
| `sys_guid` | 32 caracteres hexadecimales |
| `sys_recver` | 1 |
| nombre contiene `codigo`/`clave` | prefijo de la entidad + número (`C001`, `P001`) |
| `nombre`, `descripcion`, `razon` | texto de ejemplo legible (`Distribuidora del Sur`, `Caja de 20 kg`) |
| `email`, `correo` | `ejemplo@ejemplo.com` |
| `rfc` | `XAXX010101000` |
| `telefono` | `4430000000` |
| `cp` | `58000` |
| otro `string`/`memo` | texto corto que respeta el tamaño |
| `int` | entero pequeño (`fixed` o `when` si aplica: el primer estado permitido) |
| `decimal` | con la escala de la columna (`125.50`) |
| `datetime` / `date` / `time` | `"2026-12-17T10:30:00"` / `"2026-12-17"` / `"10:30:00"` |
| `bool` | `1` |
| `fixed` | su valor |
| referencia | objeto con su clave y campos declarados |
| colección | **2 filas** |
| parte | objeto completo |

- Los `compute` y `virtual` se **evalúan** sobre los datos ficticios (el total es la suma de los importes de las 2 filas), incluidos los de las partes. Los `compute` que usan `next()` no se evalúan (el campo conserva su valor ficticio); los `set` no se aplican. El `folio` declarado sí: prefijo y relleno con el `sys_pk` (`V2-000001`, `COT-00001`).
- `sys_guid` de 32 hexadecimales en el documento, en cada referencia y en cada fila. La lista trae 3 documentos (el primero es el de `documento`) y, si el elemento declara `summary`, sus totales calculados sobre esos 3.
- No toca la base de datos.

---

## 14. Generador de clase JS (§5.8 del diseño)

`elem.js_class(&E)` genera una clase y `elem.js_module(&S)` un módulo ES con el prólogo común (`elem.js_runtime()`) y una clase por elemento no abstracto (`src/element.js.dkh`; prueba en `pruebas/js.test.mjs`).

- `export class Factura { … }` con `static schema` (forma resumida: campos y tipos, referencias, partes, colecciones, `fixed`, protegidos, operaciones con `action`, `when` y si escriben, y `untranslated`) y `static calc` (funciones traducidas).
- `constructor(data)`, `static blank()`, `static from(json)`, `toJSON()` (fechas en ISO, bool 0/1, solo campos del elemento), `protectedFields` y `canDo(op)` (compuerta `when` contra el valor actual).
- `recalc()`: `compute` de filas de colecciones, luego raíz, luego `virtual`. (prototipo: todavía no calcula los `compute`/`virtual` de las partes, que el motor sí calcula.) Se traducen las expresiones sin `next()`, `now()` ni `today()`; las demás quedan listadas en `schema.untranslated` (para ellas, la operación `nowrite`). No se traduce DKL de ganchos a JS.
- (prototipo) No hay métodos que llamen al endpoint (`create()`, `update()`, …): la clase solo modela el documento; la llamada HTTP queda a cargo de la página.

### 14.2 Cliente declarativo (`src/element.client.js`)

Tiempo de ejecución JS **genérico** (no se genera por elemento ni se escribe por vista): lo sirve el enlace con `?_view=client.js` y agrega `ElementClient.register(<descripción>)`, donde la descripción es `elem.client_meta(S, elemento)` (`src/element.client.dkh`): campos (tipo, escala, `protected`, `computed`), `computes` y `virtuals` como **expresiones del mini lenguaje** (en orden), `defaults`, referencias (claves, campos y el elemento con el que se buscan: el primero cuya entidad es la de la referencia), partes, colecciones, operaciones (`write`, `action`, `when`, `confirm`) y `summaries`. El cliente trae su propio intérprete del mini lenguaje (§4.4; sin `eval`): las expresiones con `next()`, `now()`, `today()`, `hours()` o `days()` no se calculan en el cliente (las calcula el servidor al leer o escribir).

En la vista basta con el `<script src="/!/<paquete>/<entidad>/?_view=client.js">` y estos atributos (la vista no lleva `jscode`):

| Atributo | Dónde | Efecto |
|---|---|---|
| `data-el-element="venta"` | `form` del documento | Enlaza el formulario. Sus controles se leen por su `name` con puntos (misma convención que el enlace, §12.5), incluidos los de fuera con `form="<id>"` |
| `data-el-id="5"` | el mismo `form` | `sys_pk` del documento; vacío o 0 = nuevo (solo `create` y operaciones `nowrite`) |
| `data-el-endpoint="/!/p/e/"` | el mismo `form` (opcional) | Base para las búsquedas; por omisión, la ruta del script |
| `data-el-row="<clave>"` | contenedor de una fila (`tr`) | Fila de una colección (la clave es el segundo segmento del `name`: `renglones.<clave>.cantidad`) |
| `data-el-field="importe"` | cualquier elemento | Muestra un `compute`/`virtual` (dentro de una fila, el de esa fila). Un `input` con el `name` del campo calculado también se actualiza |
| `data-el-field="estado"` + `data-el-value="2"` | cualquier elemento | Aporta un valor de solo lectura (p. ej. el estado en la pastilla) para `when` y las expresiones |
| `data-el-format="#,0.00"` | con `data-el-field` | Decimales y separador de miles de lo mostrado (por omisión: 2 decimales en `decimal`) |
| `data-el-op="emitir"` | `form` o botón de una operación | Se deshabilita si la compuerta `when` no se cumple (o el documento es nuevo); al enviarlo pide el `confirm` declarado |

**`edit-table name="<colección>"`** dentro del formulario: sus filas (`DataArray`) son la colección (claves con punto, `producto.codigo`, se despliegan como objetos); se vigila su `DataArray`. El cliente escribe en sus filas (API pública: `UpdateDataMember(…, stopfire)` al recibir `rowchange`, `Columns`, `GetTrByIndex`, `SetTdValue`) lo que declara la colección: al cambiar la clave de una referencia (`producto.codigo`), los campos de la referencia (`producto.descripcion`) y los `default` que dependen de ella (consultando `?_view=buscar-<elemento>`); en cada cambio, los `compute` y `virtual` de la fila (una fila sin nada capturado no se toca). Las columnas de un `compute`/`virtual` o de un campo de referencia que no es su clave quedan de solo lectura si la vista no dijo otra cosa. Por eso la vista no lleva `edit-th formula` ni `data-fill` de lo que ya declara el elemento (cliente 0.2). Si una colección no tiene controles ni `edit-table` en la vista, el cliente no recalcula los `compute` ni los `virtual` de la raíz: se quedan con lo leído del formulario (controles y `data-el-value`), y con eso se evalúan las compuertas `when` (cliente 0.2.1; antes un estado calculado se recalculaba con cero renglones y deshabilitaba las operaciones).

Comportamiento: en cada `input`/`change` recalcula como el motor (filas, raíz, virtuales) y pinta los `data-el-field`; al cambiar una referencia (`<ref>.<clave>` o `<col>.<fila>.<ref>.<clave>`) con `default` declarado, busca el registro en `?_view=buscar-<elemento>&f.<clave>=<valor>` y pone los campos predeterminados; los componentes con guion (`input-key`) se vigilan por su `value`. Habilita o deshabilita `data-el-op` según `when`, y el formulario completo según `update` (o `create` si es nuevo) y los campos `protected`/calculados: `readonly` a los `input`, `disabled` a los `select`, al `edit-table` (form-associated: queda `ReadOnly` y no se envía) y a los componentes con guion (`disabled="true"`, que `input-key` atiende; su `input` oculto sí se envía), `data-el-readonly` en todos para el CSS, y el botón de guardar deshabilitado. La vista no necesita CSS para bloquear (`pointer-events`). El envío del formulario del documento o de una operación se cancela si la compuerta no se cumple o si el usuario no confirma. Evento `el-recalc` (con el documento calculado) en el `form`. Pruebas: `pruebas/client.test.mjs` (intérprete y cálculo) y la prueba con navegador de ventas2.

**Cliente 0.3** (requiere `edit-table` 2.0.0-beta.8; nota `notas/cliente-0.3-barra-catalogo-listas.md`): en cada `edit-table[name]` enciende la barra «Agregar renglón» / «Quitar renglón» (`RowButtons`, salvo `row-buttons="false"` en la vista); en cada columna `Lookup` que es la clave de una referencia pone con `SetLookupDefaults` lo que la vista no declaró (`data-source` = `?_view=buscar-<lookup>&f.<clave>|<texto>__like=@search`, `data-text`, `columns`, `empty-search="true"`), y en las columnas `Select` sin `keyfield`, `show-option-text="true"`. En las listas (`ElementClient.lists`, al cargar): `form[data-el-filter]` se envía solo al cambiar un `select`, fecha, casilla o componente (reinicia `page`), y `th[data-el-sort="campo"]` ordena con `order=campo` / `campo:desc` (clic, Enter o Espacio; `aria-sort`).

**Cliente 0.4** (con `edit-table` 2.0.0-beta.9; nota `notas/cliente-0.4-tab-exit.md`): en cada `edit-table[name]` pone `TabExit = true` si la vista no declaró `tab-exit` en la tabla ni `data-et-tab-exit` en un contenedor: Tab en la última celda y Mayús+Tab en la primera salen de la rejilla, Esc (fuera de edición) suelta el foco al siguiente control y la tabla es parada de Tab. V12 no lo activa en sus propias rejillas (webshell 1.3.5); para apagarlo en una vista, `tab-exit="false"`. Con un componente anterior no hace nada.

**Cliente 0.5** (nota `notas/cliente-0.5-guardar-pendiente.md`): antes de enviar un formulario (`submit` y `formdata`, en captura) confirma con `ConfirmEdit(CurrentTd())` la celda que se está editando en cada `edit-table` del formulario o que lo nombra con `form=`. Sin esto, lo tecleado sin Enter (y el renglón nuevo, que aún no está en `DataArray`) se perdía sin aviso al hacer clic en «Guardar»: el auto-confirm del componente solo revisa cada segundo si el foco salió de la tabla. Si la celda no pasa su validación, no se envía y el foco vuelve a la tabla. Las vistas no deben escribir su propio código para esto.

**Cliente 0.6** (1.4): entiende el mini lenguaje nuevo que no necesita servidor (`null`, `isnull`, `concat`, `upper`, `lower`, `trim`, `padleft`, `padright`, `if` con texto y agregados con expresión y condición); lo que usa `user()`, `var()`, `previous.`, `input.`, rutas no cargadas o fechas del servidor lo calcula el servidor. Bloquea los controles según `protected … on/when`, `only` y `readonly`; en un `<input type="file">` de un `attachment` pone `accept` y avisa si el archivo pasa del máximo. La descripción (`client_meta`) agrega `readonly`, `guards`, `attachments`, `operations.<op>.only` y `nullok`.

---

## 15. Errores y validador

### 15.1 Códigos

| Código | HTTP | Cuándo |
|---|---|---|
| 100 | — | Error de sintaxis del `.ddm` (analizador de Devkron; solo el validador, con la línea del analizador) |
| 101 | — | No existe un archivo de modelo (o de código, en el validador) |
| 102 | — | Elemento concreto sin entidad raíz |
| 103 | — | Entidad inexistente (raíz, referencia, parte o colección) |
| 104 | — | Nombre inexistente en un miembro, clave, `fixed`, `protected`, `expose`, `hide`, `when`, `by`, grupo de `folio` o `require`; `fixed` sobre un campo oculto; `delete logical` sin `sys_deleted` |
| 105 | — | `@"col" : "campos"` (o `part`) sobre una columna que no es referencia |
| 106 | — | No se puede inferir el enlace de una colección (0 o más de 1 referencia a la raíz) |
| 107 | — | Nombre expuesto repetido |
| 108 | — | Ancestro no definido |
| 109 | — | Ciclo de herencia |
| 110 | — | Clave declarada sin índice único en la entidad (en una colección, el índice puede incluir la columna de enlace, §3.4.4) |
| 111 | — | Construcción desconocida o fuera de lugar dentro de un elemento, colección, parte, referencia u operación; modo de operación o de `delete` desconocido |
| 112 | — | `expose` y `hide` en un mismo bloque (o en la raíz de un mismo elemento); `hide` de una columna de identidad o de control (§3.17) |
| 113 | — | `expose` de un descendiente que nombra un campo que un ancestro ocultó con `hide` (§3.17, §9) |
| 115 | — | Gancho no permitido en esa operación (`init`/`ext` en `read`/`list`/`blank`) |
| 117 | — | Elemento escrito dos veces (solo el validador desde 1.6; el motor toma el último) |
| 120 | — | Expresión inválida (sintaxis, función desconocida, aridad, `next()` en `virtual`) |
| 121 | — | Nombre (campo o colección) desconocido en una expresión |
| 122 | — | `compute`/`set`/`folio` sobre un campo inexistente o de sistema; `folio` numérico con `prefix` |
| 123 | — | `default` con fuente que no es `referencia.campo`, referencia inexistente o campo no declarado en ella |
| 124 | — | `summary` que no es `sum`/`count`/`min`/`max`/`avg` de un campo; en un informe, `param range` sobre una ruta que no es fecha o usado como valor; `group`, `where` u `order` sin `measure` en uno `from sql` |
| 118 | — | Informe o tablero escrito dos veces (solo el validador desde 1.6; el motor toma el último) |
| 125 | — | Expresión de `kpi` o de periodo inválida; tipos de periodo que no casan; informe con dos parámetros de tiempo sin enlace por nombre |
| 130 | — | Función de gancho no encontrada en los archivos de código (`codigo=` del validador) |
| 132 | — | `folio` sin índice único con su columna (y la de `by`; las demás solo de `fixed`) (§3.13, 1.5; solo validador) |
| 133 | — | `compute` que usa su propio campo u otro `compute` declarado después en el mismo nivel (§4.1, 1.5; solo validador) |
| 140 | — | Bases ajenas: `map` fuera de una entidad externa, campo de control desconocido o repetido, `map` sin columna, varias columnas fuera de `sys_pk`, política desconocida ([ESPEC-externo.md](ESPEC-externo.md)) |
| 141 | — | Tabla propia con `ref:` (llave foránea) hacia una tabla externa: se usa `link "col" to "tabla"` |
| 126 | — | Un elemento `readonly` declara una operación que escribe (§3.18) |
| 127 | — | Informe `from sql` sin consulta o con una que no es de solo lectura (ESPEC-report-dashboard.md §3.7) |
| 199 | — | Error del validador sin código reconocible (mensaje original) |
| 201 | 404 | Elemento inexistente o abstracto |
| 202 | 404 | Operación inexistente o quitada (`none`) |
| 203 | 409 | La compuerta `when` no se cumple |
| 204 | 403 | Sin privilegio para la acción |
| 205 | 404 | Documento no encontrado |
| 206 | 409 | Conflicto de concurrencia (`sys_recver` distinto) |
| 207 | 422 | Referencia sin resolver |
| 208 | 422 | Clave y `sys_pk` no coinciden |
| 209 | 400 | Falta la identidad del documento |
| 210 | 422 | Entrada inválida: tipo, `required`, `require`, `check`, `sys_recver` faltante en `update` |
| 211 | 422 | Rechazado por un gancho (devolvió 0 o lanzó un error) |
| 212 | 409 | `create` con una clave que ya existe |
| 213 | 404 | Informe, tablero o `kpi` inexistente |
| 214 | 500 | La función de un gancho no existe en el programa |
| 216 | 504 | Un informe tardó más que `report_timeout` |
| 217 | 422 | Un informe pasó de `report_max_rows` renglones |
| 218 | 400 | Parámetro o periodo de informe o tablero inválido |
| 219 | 500 | `user()`, `var()` sin omisión o `folio … mask` sin su función en la configuración; en V12, `own` sin regla (§8.6) |
| 220 | 422 | El documento creado queda fuera del alcance del elemento (`where`, `fixed in`, `own`) (§3.23) |
| 221 | 500 | El elemento guarda archivos y la configuración no dice dónde, o no se pudo guardar (§3.22) |
| 222 | 422 | Archivo rechazado: tipo, tamaño, vacío o contenido que no corresponde |
| 223 | 500 | Informe `from sql` sin consulta para el motor de la conexión |
| 215 | 403 | Escritura en una tabla externa de solo lectura (política `readonly`, sin llave primaria, o llave de texto o compuesta) |
| 224 | 409 | Alta simultánea: el folio que asignó el motor chocó con su índice único o hubo un interbloqueo al tomarlo; se deshizo todo, «Operación simultánea rechazada, por favor reintente» (§3.13, 1.5) |
| 301 | 500 | Motor de base de datos sin implementación en la capa de consultas |
| 302 | 400 | Operador de filtro desconocido |
| 303 | 400 | Campo de filtro u orden desconocido |
| 305 | 500 | No se encontró un archivo de la extensión que se sirve al navegador (`element.client.js`, `chart.umd.min.js`): falta instalar `dkl-ddm` en la raíz de Devkron |
| 401 | — | Advertencia: falló un gancho `ext` |
| 402 | — | Advertencia: `save` con `newer` no actualizó (lo guardado es igual o más reciente) |
| 403 | — | Advertencia: un archivo reemplazado o de un documento borrado no se pudo eliminar |
| 131 | — | Advertencia del validador: el elemento usa ganchos (recordatorio: solo lógica de negocio real) |
| 142 | — | Advertencia del validador: la tabla externa raíz del elemento es de solo lectura (y por qué) |
| 143 | — | Advertencia del validador: campos de control ausentes en la tabla externa y qué función se apaga |
| 144 | — | Advertencia del validador: `folio` sin índice único en una tabla externa (el índice se crea en su base) |

Rangos: 1xx carga y validación (100, 13x y 199: solo validador), 2xx petición, 3xx consultas, 4xx advertencias de ejecución. 114, 116, 119, 128 y 129 quedan reservados (123 y 124 ya se usan; 112 y 113 son de `expose`/`hide`, 1.2.0). 131, 142, 143 y 144 son advertencias aunque estén en el rango 1xx. El endpoint usa además los HTTP 404 (elemento no expuesto, código 201) y 405 (método no admitido, código 202).

### 15.2 Errores del cargador

El cargador (`elem.load`/`elem.compile`) valida al cargar y **se detiene en el primer error** (lo lanza como `[ddm-element <código>] mensaje`). La carga ocurre en la primera `elem.run` (o `elem.model`) de la configuración, así que `elem.run` responde ese error en su sobre (`ok: 0`, HTTP 500 en el endpoint). El mensaje cita el elemento o el nombre afectado, sin línea; la línea la da el validador.

### 15.3 Validador (`src/element.validar.dkl`)

Pieza de primera clase, determinista, para usar **antes de instalar** (Vika, App Builder, el entorno):

```text
dkl validar.dkl modelo=ruta.ddm[,otra.ddm] [codigo=procesos.dkl,otro.dkh] [formato=json]
```

Revisa:

| Qué | Códigos |
|---|---|
| Existencia de los archivos de modelo y de código | 101 |
| Sintaxis del `.ddm` (error del analizador de Devkron, con su línea) | 100 |
| Entidades y abstractos (ascendentes, referencias) | los del cargador, con el prefijo «Entidades:»; desde 1.5, en la línea de la entidad que cita el mensaje (o de su columna) |
| Elementos escritos dos veces | 117 (en la aparición repetida, 1.5). Repetidos por un `#include`: sin error (1.6) |
| Cada elemento concreto: todo lo que revisa el cargador (entidades, columnas, referencias, partes, enlaces, alias, ancestros, ciclos, claves, construcciones fuera de lugar, ganchos no permitidos, `when`, `set`, `compute`, `virtual`, `folio`, `require`, `check`, `where`, `own`, `attachment`, `only`) | 102–113, 115, 120–123, 126 |
| Cada función de gancho existe en los archivos `codigo=` (declaraciones `nombre::` o `function nombre(`, sin distinguir mayúsculas) | 130 |
| Elementos que declaran ganchos propios | 131 (advertencia) |
| `folio` sin índice único que lo respalde (§3.13, 1.5) | 132; 144 (advertencia) en tabla externa |
| `compute` que usa su propio campo u otro declarado después en el mismo nivel (§4.1, 1.5) | 133 |

No revisa (decisión de 1.5): tipos en `compute`, `set` o `check`; tipos de columna; la base ajena de una tabla externa (no se conecta).

- Reporta **todos los elementos con error**, como máximo **un error por elemento** (el primero que encuentra el cargador). Si hay error de sintaxis no revisa los elementos.
- Línea: la del error del analizador (100) o, para los demás, la de la declaración del elemento (`element "X"`/`document "X"`, al inicio de la línea: no cuenta `of element "X"`), afinada buscando desde ahí, hasta la siguiente declaración, el primer nombre citado entre comillas simples en el mensaje (de una clave `'["a","b"]'`, su primer campo). Si el mensaje no cita nombres, se busca la expresión que trae al final (`… en la expresión: ifnull(fecha, 0)`). 132 y 133 van en la línea del `folio` o del `compute` (dentro de su colección). Repetidos (117, 118): la segunda aparición. Si no se encuentra, 0.
- Sin `codigo=`, no revisa la existencia de las funciones de gancho (no hay 130).
- Sale con **código 1** si hay errores (lanza «El modelo tiene errores») y 0 si solo hay advertencias o nada.

Formato texto (por omisión), un renglón por mensaje y un resumen al final:

```text
pruebas/modelo/ventas.ddm:96: E104 [DocVenta] La columna 'statusadmin' no existe en 'venta' (elemento en 'DocVenta')
pruebas/modelo/ventas.ddm:127: E108 [Factura] El elemento ancestro 'DocVentas' no está definido
pruebas/modelo/ventas.ddm:139: W131 [VentaConGanchos] 4 gancho(s) DKL declarados: deben ser solo lógica de negocio (folios, importes, totales y cambios de estado se declaran con set/compute)
7 elemento(s), 2 error(es), 1 aviso(s)
```

Formato JSON (`formato=json`):

```json
{"ok": 0, "elements": 7,
 "errors": [
   {"file": "pruebas/modelo/ventas.ddm", "line": 96, "element": "DocVenta", "code": 104,
    "message": "La columna 'statusadmin' no existe en 'venta' (elemento en 'DocVenta')"},
   {"file": "pruebas/modelo/ventas.ddm", "line": 127, "element": "Factura", "code": 108,
    "message": "El elemento ancestro 'DocVentas' no está definido"}
 ],
 "warnings": [
   {"file": "pruebas/modelo/ventas.ddm", "line": 139, "element": "VentaConGanchos", "code": 131,
    "message": "4 gancho(s) DKL declarados: deben ser solo lógica de negocio (folios, importes, totales y cambios de estado se declaran con set/compute)"}
 ]}
```

Los números de línea y los conteos del ejemplo son ilustrativos.

---

## 16. Ejemplos completos

### 16.1 Modelo (`pruebas/modelo/ventas.ddm`, parte de elementos)

Sin ganchos para la plomería: el folio, el estado inicial, los importes, el total, el contador de artículos, la cancelación, el folio de texto de `Cotizacion` y sus validaciones son declarativos. `VentaConGanchos` existe solo para probar los ganchos y su orden.

```dkl
	abstract element "Foliado"
	{
		protected "folio"
		operation "create"
		{
			set "folio" = "next(folio, serie)"
		}
	}

	element "DocVenta" of "venta" : "Foliado"
	{
		key "sys_guid"
		key "serie, folio"
		@"statusadministrativo" as "estado"
		@"icliente" as "cliente" : "codigo, nombre"
		{
			key "codigo"
			@"izona" as "zona" : "clave, nombre"
		}
		part @"idomicilio" as "domicilio"
		{
			virtual "etiqueta" string = "ciudad"
		}
		collection "partidas" : "dventa"
		{
			@"iproducto" as "producto" : "codigo, descripcion"
			{
				key "codigo"
			}
			compute "importe" = "round(cantidad * precio, 2)"
		}
		compute "total" = "sum(partidas.importe)"
		virtual "articulos" int = "count(partidas)"
		input "aviso" string
		operation "create"
		{
			set "estado" = 1
			ext do prueba.avisar
		}
		operation "cancelar" action "VD14" when "estado" in (1, 2)
		{
			set "estado" = 3
		}
		operation "calcular" nowrite
	}

	element "Factura" : "DocVenta"
	{
		fixed "documento" = 4
	}

	document "NotaCredito" : "DocVenta"
	{
		fixed "documento" = 5
		operation "cancelar" none
	}

	// Elemento solo para probar los ganchos y su orden (lógica de negocio simulada)
	element "VentaConGanchos" : "Factura"
	{
		operation "create"
		{
			pre do prueba.validar
			init do prueba.marcar
			pos do prueba.registrar
		}
		operation "rechazar"
		{
			pre do prueba.rechazar
		}
	}

	element "Cliente" of "cliente"
	{
		key "codigo"
		@"izona" as "zona" : "clave, nombre"
		{
			key "clave"
		}
		delete logical
	}

	// Folio de texto declarado, validaciones declaradas y protected dentro de una colección
	element "Cotizacion" of "cotizacion"
	{
		key "clave"
		folio "clave" prefix "COT-" digits 5
		@"icliente" as "cliente" : "codigo"
		{
			key "codigo"
		}
		collection "lineas" : "dcotizacion"
		{
			protected "precio"
		}
		operation "create"
		{
			require "serie" message "La serie es obligatoria"
			check "importe > 0" message "El importe debe ser positivo"
			set "aprobada" = 0
		}
		operation "aprobar" when "aprobada" in (0)
		{
			require "lineas" message "Una cotización sin líneas no se aprueba"
			check "importe < 10000 or not(aprobada)" message "Las cotizaciones de 10,000 o más requieren otra autorización"
			set "aprobada" = 1
		}
	}

	element "Producto" of "producto"
	{
		key "codigo"
	}
```

Entidades (`estadodoc`, `zona`, `cliente`, `producto`, `domicilio`, `venta`, `dventa`, `cotizacion`, `dcotizacion`) en el mismo archivo:
- `venta` tiene `index "ux_venta_folio" unique` sobre `serie, folio`, que satisface la clave compuesta y respalda `next(folio, serie)`.
- `venta.statusadministrativo` es `ref:"estadodoc"` y `estadodoc` deriva de `EnumModel`: `estado` es un campo escalar (P3) que usan `set` y `when`.
- `cotizacion.clave` es `string(20) unique`: `key "clave"` y `folio "clave" prefix "COT-" digits 5` (`COT-00001`, `COT-00002`…).
- `Cotizacion` protege `precio` dentro de la colección `lineas`, valida con `require`/`check` en `create` y en `aprobar`, y cambia `aprobada` con `set` bajo la compuerta `when "aprobada" in (0)` (un `bool`).

### 16.2 `create` de una factura

`POST /Factura` (o `elem.run(cfg, "Factura", "create", params, input)`):

```json
{
  "serie": "A",
  "folio": 999,
  "fecha": "2026-12-17T10:30:00",
  "estado": 1,
  "documento": 7,
  "total": 1,
  "cliente": { "codigo": "C0077" },
  "domicilio": { "calle": "Av. Hidalgo 120", "ciudad": "Morelia", "cp": "58000" },
  "partidas": [
    { "producto": { "codigo": "P015" }, "cantidad": 10, "precio": 25.5 },
    { "producto": { "sys_pk": 16 }, "cantidad": 1, "precio": 80 }
  ],
  "aviso": "enviar por correo",
  "color": "ignorado"
}
```

Qué hace el motor, sin una línea de DKL salvo el aviso: `folio` y `total` se descartan (protegidos: `folio` por `Foliado`, `total` por ser `compute`); `documento` se impone a 4 (`fixed`); `color` se ignora (P8); `aviso` (`input`) no se escribe y los ganchos lo leen en `ctx.eventdata.input`. `cliente` se resuelve por `codigo`, el primer producto por `codigo` y el segundo por `sys_pk`. Dentro de la transacción, `set` pone `folio = next(folio, serie)` (máximo de la serie A entre las facturas + 1) y `estado = 1` (el 1 que mandó el cliente se sobrescribe igual); `compute` calcula `importe` de cada partida (`255.00`, `80.00`) y `total = 335.00`; se escribe, se confirma y `prueba.avisar` corre en `ext`. La respuesta trae además `articulos = 2` (`virtual` de la raíz) y `domicilio.etiqueta = "Morelia"` (`virtual` de la parte).

### 16.3 Respuesta de `read`

`GET /Factura/1042`:

```json
{"ok": 1, "warnings": [],
 "data": {
  "sys_pk": 1042, "sys_guid": "7c1d0c2e5b3a4f6e9a102f4b8e6d1a55", "sys_recver": 1,
  "serie": "A", "folio": 518, "fecha": "2026-12-17T10:30:00", "documento": 4, "estado": 1,
  "cliente": {"sys_pk": 77, "sys_guid": "3f0a9b8c7d6e5f4a3b2c1d0e9f8a7b6c", "codigo": "C0077", "nombre": "Distribuidora del Sur",
              "zona": {"sys_pk": 3, "sys_guid": "0b6e2f1a9c4d4e7f8a1b2c3d4e5f6a7b", "clave": "CEN", "nombre": "Centro"}},
  "domicilio": {"sys_pk": 310, "sys_guid": "5d2a7e9c1b3f4a6d8e0c2b4a6f8d0e1c", "sys_recver": 1,
                "calle": "Av. Hidalgo 120", "ciudad": "Morelia", "cp": "58000", "etiqueta": "Morelia"},
  "total": 335.0, "notas": null, "articulos": 2,
  "partidas": [
    {"sys_pk": 9001, "sys_guid": "a1b2c3d4e5f60718293a4b5c6d7e8f90", "sys_recver": 1,
     "producto": {"sys_pk": 15, "sys_guid": "9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b", "codigo": "P015", "descripcion": "Caja de 20 kg"},
     "cantidad": 10, "precio": 25.5, "importe": 255.0},
    {"sys_pk": 9002, "sys_guid": "b2c3d4e5f60718293a4b5c6d7e8f90a1", "sys_recver": 1,
     "producto": {"sys_pk": 16, "sys_guid": "8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a", "codigo": "P016", "descripcion": "Costal de 50 kg"},
     "cantidad": 1, "precio": 80.0, "importe": 80.0}
  ]
 }}
```

### 16.4 `list` con filtros

`GET /Factura?filter=[{"field":"cliente.zona.clave","op":"=","value":"CEN"},{"field":"estado","op":"in","value":[1,2]}]&order=[{"field":"fecha","dir":"desc"}]&fields=["folio","fecha","cliente.nombre","total"]&page=1&size=20` (valores codificados para URL):

```json
{"ok": 1, "warnings": [],
 "data": {"items": [
   {"sys_pk": 1042, "folio": 518, "fecha": "2026-12-17T10:30:00",
    "cliente": {"sys_pk": 77, "nombre": "Distribuidora del Sur"}, "total": 335.0}
  ], "page": 1, "size": 20, "total": 1}}
```

SQL que produce la capa para MySQL (forma; los valores van enlazados): `SELECT … FROM venta t0 LEFT JOIN cliente t1 ON t0.icliente = t1.sys_pk LEFT JOIN zona t2 ON t1.izona = t2.sys_pk WHERE t0.documento = @p1 AND t2.clave = @p2 AND t0.statusadministrativo IN (@p3, @p4) ORDER BY t0.fecha DESC LIMIT 20 OFFSET 0`.

### 16.5 Operación propia con concurrencia

`POST /Factura/1042/cancelar` con `{"sys_recver": 1}`:
- `estado` guardado = 1 → la compuerta pasa y `set "estado" = 3` lo cambia, sin gancho; con `estado` = 3 respondería **203** (HTTP 409).
- Si otro usuario actualizó antes (`sys_recver` guardado = 2) → **206** (HTTP 409).
- `NotaCredito` no tiene `cancelar` (`none`) → **202** (HTTP 404).

### 16.6 Función de gancho

Ver §8.5.

---

## 17. Decisiones provisionales y problemas encontrados

### 17.1 Decisiones provisionales — confirmar con Emmanuel

| # | Punto | Decisión provisional | Alternativa descartada y por qué |
|---|---|---|---|
| P1 | Falla de `ext` | Éxito con advertencia 401; el documento queda guardado | Responder error: engaña al cliente, porque el documento ya se confirmó y reintentar duplicaría |
| P2 | Clave de una entidad referida | `key` dentro del bloque de la referencia (parte o colección); por omisión `sys_guid`; `sys_pk` siempre | Clave en un elemento base de la entidad referida: obliga a declarar un elemento por catálogo antes de poder referirlo; se puede agregar después como respaldo |
| P3 | Catálogos `EnumModel` | **Resuelto (coordinador, 04:05):** una columna `ref:` a una entidad que desciende de `EnumModel` (directamente o por abstractos) es campo escalar (`id`) en todo el elemento: JSON, `when`, `protected`, `set`, `require`, expresiones y validación. Prevalece sobre P16 | Objeto cuando se piden campos: duplica formas en el JSON y en la clase JS sin un caso que lo pida hoy |
| P4 | Ganchos en `read`/`list` | Admiten `pre` y `pos`; `init`/`ext` son 115 | Sin ganchos: obligaría a envolver el motor para filtrar por usuario o enriquecer la salida |
| P5 | Colecciones en `update` | Presente = verdad completa; ausente = no se toca; `save` admite `scope partial` | Declarar alcance también en `update`: más sintaxis; la forma elegida es la que espera un formulario maestro-detalle |
| P6 | Nombres expuestos en el modelo | Tras un alias, todo usa el nombre expuesto | Notación de columna: rompe el principio «del elemento hacia arriba solo existe el nombre expuesto» |
| P7 | Palabras pendientes | `abstract`, `as`, `key`, `part`, `save`, `by`; `replace` para sustituir ganchos; nuevas `delete logical`, `scope partial`, `newer`, `folio … prefix … digits … by`, `require … message`, `check … message` | `override`/`only` para sustituir: `replace` se lee mejor junto a `none` y es una sola palabra en el patrón `'$mode'` |
| P8 | Campos ajenos en la entrada | Se ignoran sin advertencia | Rechazar: rompe a clientes que mandan el documento leído completo (con campos calculados o de versiones nuevas) |
| P9 | Política de borrado | Por elemento con `delete logical`; por omisión físico | Lógico siempre: deja basura en tablas de detalle sin necesidad; global: no permite mezclar catálogos y documentos |
| P10 | Helpers de presentación | Fuera de este prototipo | — |
| P11 | `element` frente a `document` | Sinónimos (no chocan con `dkli.dkh`) | Elegir uno: es decisión de nombre; mientras tanto los dos funcionan y cambiar luego es quitar 8 patrones |
| P12 | Fechas en JSON | Texto ISO sin zona; en la entrada también el número DKL | Número DKL en la salida: el navegador y Websencia lo tendrían que convertir siempre |
| P13 | `bool` en JSON | Entrada `true/false` o 0/1; salida 0/1 | Salida `true/false`: DKL no tiene booleano propio y el JSON de DKL emite números |
| P14 | Campos `sys_*` | Protegidos siempre; viajan `sys_pk`, `sys_guid`, `sys_recver`; `sys_guid` se acepta al crear | Exponer todos: ruido y riesgo de que el cliente los escriba |
| P15 | Columna de enlace de colección | No viaja en la fila | Viajar: redundante y permitiría mover filas de documento |
| P16 | Referencia sin campos declarados | Viaja como objeto `{sys_pk, sys_guid}`; excepción: referencias a `EnumModel` (P3) | Escalar: dos formas para la misma cosa según se declare o no |
| P17 | `when` | Lista de números o cadenas; compara con `previous`; en `create` no aplica | Comparar con lo que llega: el cliente podría saltarse la compuerta mandando otro estado |
| P18 | Sintaxis de cálculos y asignaciones | `compute "campo" = "expr"` (guardado, calculado al escribir), `virtual "nombre" tipo = "expr"` (calculado al leer), `set "campo" = "expr"` dentro de `operation`; un número suelto vale como expresión | Ganchos DKL para importes y totales (lo que se quería evitar); una sola palabra para guardado y no guardado: confunde cuándo se calcula y si se guarda |
| P19 | Mini lenguaje de expresiones (§4.4) | Aritmética, comparación, lógicos, agregados de colección, `round` comercial, `abs`, `if`, `ifnull`, `now`, `today`, `next`; cadenas con comillas simples; resultado numérico; sin concatenación; campos solo de la misma fila | Expresiones DKL completas evaluadas con `eval`: no se pueden validar de forma determinista ni traducir a JS/SQL; navegar referencias (`cliente.limite`): exige uniones al escribir y queda para después |
| P20 | `next()` y `folio` | Consecutivo `MAX(campo)+1` dentro de la transacción con `SELECT … FOR UPDATE`, filtrado por `fixed` y por el campo de grupo. Riesgo de dos altas con el mismo número **mitigado** con el bloqueo de InnoDB (la segunda espera); el índice único queda como última defensa. Sigue provisional: bloquea más filas de las necesarias y depende del nivel de aislamiento | Tabla de folios con `SELECT … FOR UPDATE` (como `foliosdocumentos` de V12): exacto bajo concurrencia pero exige una entidad más y su mantenimiento; `MAX()+1` sin bloqueo: dos altas simultáneas leían el mismo máximo |
| P21 | Folio declarado | `folio "campo" [prefix "P-" digits N] [by "grupo"]` a nivel de elemento; se asigna en `create` (y `save` que crea) tras los `set` y antes de `init`, con bloqueo; numérico = `MAX+1`, texto = número tras el prefijo + 1 con relleno; el campo queda protegido (§3.13) | `set "folio" = "next(folio, serie)"` como única forma: no admite prefijo ni relleno, exige proteger el campo a mano y no corre en `save` (que no ejecuta los `set` de `create`) |
| P22 | Validaciones declaradas | `require "a, b" [message "…"]` y `check "expr" message "…"` dentro de `operation`; corren después de `compute`, antes de escribir, también en `nowrite`; fallan con 210 y el mensaje (§3.14) | Ganchos `pre`/`init` para validar: es plomería en DKL, no se valida de forma determinista ni se traduce a JS; `required` de la entidad: es global y no permite mensajes ni reglas por operación |
| P23 | `sys_recver` obligatorio | `update` lo exige (210 si falta); `save`, `delete` y operaciones propias lo comparan solo si viene | Exigirlo siempre: rompe importaciones con `save` y operaciones de estado que el cliente pide sin haber leído; no exigirlo nunca: un formulario que olvide enviarlo pisaría cambios ajenos en silencio |
| P24 | Nombre del elemento en la ruta | Sin distinguir mayúsculas (`elem.element`), porque el enrutador de Devkron entrega los parámetros de ruta en minúsculas; el motor usa el nombre canónico | Distinguir mayúsculas: ninguna ruta llegaría a `Factura`; exigir nombres de elemento en minúsculas: rompe la convención de nombres del modelo |

Decisiones provisionales adicionales tomadas al redactar (mismo tratamiento):

| # | Punto | Decisión provisional |
|---|---|---|
| E1 | Identidad del documento y `protected` | Las claves se leen de la entrada **antes** de quitar los protegidos (§3.4.2) |
| E2 | Orden de identidad | `params.id` → `sys_pk` → `params.key` → claves en la entrada |
| E3 | Cambios de `ctx.doc` en `pos` | Implementado: el motor compara los escalares no de sistema de la raíz antes y después de `pos` y reescribe lo cambiado con un `UPDATE` sin subir `sys_recver` (paso 12b). Partes y colecciones cambiadas en `pos` no se reescriben |
| E4 | Declaraciones de `save` | **Cambiada al implementar:** solo corren las declaradas en `save` (`when`, `action`, `set`, `require`, `check`, ganchos); `folio` sí se asigna cuando `save` crea. Antes se había especificado correr también las de `create`/`update` |
| E5 | `required` | Se comprueba después de `init`, `compute`, `require` y `check`, en la raíz nueva y en las filas nuevas (implementado) |
| E6 | `sys_recver` ausente | No se comprueba, salvo en `update` (P23); las filas de colección no se comparan |
| E7 | `nowrite` | Sin transacción; `pre`, `set`, `init`, `compute`, `require`/`check`, `pos`; sin `folio` ni `ext`; devuelve `ctx.doc`; sin identidad trabaja sobre un borrador (`POST /<e>/-/<op>`) |
| E8 | `replace` | Sustituye todos los ganchos heredados de esa operación (todas las fases); hoy no sustituye `set`, `require` ni `check` (prototipo) |
| E9 | Claves en herencia | Se unen, ancestros primero |
| E10 | Diamante | Un ancestro se aplica una vez |
| E11 | Partes | `null` borra la parte; ausente no la toca |
| E12 | `scope`/`newer` | Solo tienen efecto en `operation "save"` (prototipo: fuera de `save` se ignoran, todavía sin 111) |
| E13 | Tamaño de página | 50 por omisión, 500 máximo (implementado) |
| E14 | Rutas reservadas | `blank`, `sample` y `key` en `GET`; `-` como id en `POST` (borrador) |

### 17.2 Problemas de sintaxis o semántica encontrados

1. **`pos` escribe después de escribir.** **Resuelto** (paso 12b implementado y probado: `VentaConGanchos` guarda lo que `pos` deja en `notas`). El diseño pone la escritura del modelo (paso 11) antes de `pos`, pero sus ejemplos cambiaban el estado en `pos` (`ventas.cancelar`), y el contrato dice que «lo que quede en `ctx.doc` es lo que se guarda». Con la aclaración del 03:42 el caso común se resuelve con `set` y `compute` (antes de escribir); para un gancho `pos` que aún cambie `ctx.doc`, provisional: paso 12b (E3).
2. **Gancho sin `return` rechaza.** En DKL una función sin `return` devuelve 0, que la convención interpreta como rechazo (211). Es una trampa segura para quien escriba ganchos. Provisional: se documenta `return 1` obligatorio. Alternativa a decidir: invertir la convención (solo `rise_error` rechaza).
3. **Clave compuesta con campo protegido.** `DocVenta` declara `key "serie, folio"` y hereda `protected "folio"`: si la identidad se resolviera después de filtrar, la clave nunca serviría para `save`. Resuelto con E1.
4. **Ancestros: lista en una cadena frente a cadenas separadas.** `element` usa `: "A, B"` (una cadena con comas), mientras que `entity` de DDM usa `: "A" "B"` (hasta 5 cadenas). Dos convenciones para lo mismo. Se adoptó la del diseño; conviene unificar.
5. **`modo` único por operación.** Los patrones capturan un solo `'$mode'`: no se puede pedir `replace` y `nowrite` a la vez. Si hace falta, se necesitan patrones con dos modos.
6. **`in (…)` llega como texto.** Se captura como expresión y el cargador parte `"1,2"` por comas; con cadenas (`in ("A", "B")`) el texto incluye comillas y el comportamiento depende del analizador (prototipo: usar números).
7. **`@"col" : "campos"` sin alias y `dkli.dkh`.** `dkli.dkh` define `@'@key':'&expression'` (asignar miembro de registro). En un `.ddm` no se incluye `dkli.dkh`, así que no hay choque; pero si alguien lo incluyera (o copiara el patrón a un `.dkl`), la forma sin alias sería ambigua. Recomendación: usar siempre `as`.
8. **Miembros de elemento dentro de una `entity`.** `@"col" as "x"` dentro de una `entity` se analiza sin error (el patrón es global) y el instalador lo ignora en silencio. El validador no lo detecta porque no recorre las entidades (pendiente).
9. **Línea en el validador.** El diseño pide «archivo, línea, código, mensaje», pero el árbol XML de Devkron no conserva la línea. El cargador devuelve archivo y elemento; el validador (§15.3) ubica la línea buscando la declaración en el fuente, lo que puede fallar con declaraciones repetidas en el mismo archivo o generadas por `#include`.
10. **`sys_guid` de 32 caracteres.** El JSON del diseño usa un guid con guiones (36); `TableModel` declara `string(32)`. Se especifica sin guiones (`REPLACE(UUID(),'-','')`).
11. **Exposición de una parte.** El diseño no dice si una parte sin campos expone todo; se decidió que sí (como la raíz), y con campos se restringe.
12. **`save` y los ganchos de `create`/`update`.** El diseño no dice qué ganchos corren en `save`. Implementado: solo los de `save` (E4), así que un `save` que crea **no** aplica el `set "folio" = "next(…)"` heredado de `Foliado` en `create`. Para folios que deban asignarse también en `save`, usar `folio` (P21).
13. **Alias dentro de un bloque de referencia.** No estaba definido qué hace `@"col" as "x"` sobre una columna no referencia dentro del bloque; se decidió que renombra y agrega el campo.
14. **Referencias a `EnumModel`.** **Resuelto (P3):** una referencia a un descendiente de `EnumModel` es campo escalar; P16 aplica solo a las demás. Probado: en `ventas.ddm`, `statusadministrativo` es `ref:"estadodoc"` y `estado` viaja como número y funciona en `set` y `when`.
15. **Unicidad de la clave por índice.** Una clave compuesta solo vale si hay un índice único con exactamente esos campos; un índice único más amplio no garantiza unicidad y se rechaza (110).
16. **Entidades sin `sys_pk`.** El motor depende de `sys_pk`; tablas heredadas sin él (o con llave compuesta como `maxmin`, `lincc`) quedan fuera del prototipo.
17. **Rutas del endpoint.** **Resuelto (provisional):** `GET /<e>/<id>` lee por `sys_pk` y `GET /<e>/key?campo=valor` por clave declarada (§12.1).
19. **Un estado no protegido salta la compuerta.** En `ventas.ddm`, `estado` no está protegido: `set "estado" = 1` lo fija al crear, pero un `update` (PUT) puede mandar `estado = 3` y cancelar sin pasar por `cancelar` ni su `when`/`action`. Recomendación: `protected "estado"` en todo campo que cambie por operaciones (`set` sí puede asignar protegidos). Falta decidir si el validador debe advertirlo (campo asignado por `set` en una operación con `when` y no protegido).
20. **`set` no es «valor predeterminado».** `set "estado" = 1` en `create` sobrescribe lo que mande el cliente. No hay forma declarativa de «si no viene, vale 1»; se puede escribir `set "x" = "ifnull(x, 1)"` (provisional). Falta decidir si hace falta `default`.
21. **`next()`/`folio` con grupo nulo.** `next(folio, serie)` con `serie` nula: se filtra por `serie IS NULL` (provisional). Y como `set` y `folio` corren antes de `init`, un gancho `init` que cambie la serie deja el folio calculado con la serie anterior.
22. **Comillas en las expresiones.** La expresión es una cadena DKL entre comillas dobles; sus cadenas van entre comillas simples. Un apóstrofo dentro de un texto de la expresión no tiene escape definido (prototipo: no se admite).
23. **`virtual` con agregados en `list`.** Se omite en silencio porque `list` no trae colecciones. Alternativa: calcularlo con una subconsulta (`COUNT`/`SUM` correlacionado) en la capa de consultas; queda para después.
24. **`compute` con número** (`compute "documento" = 4`) se parece a `fixed` pero no filtra al leer: son cosas distintas y conviene que el validador avise si se usa sobre un campo que otro elemento de la misma tabla declara `fixed`.
25. **Validador con un error por elemento.** Basta para corregir por rondas, pero un modelo con varios errores en el mismo elemento obliga a varias corridas (prototipo).
26. **Pendientes del diseño que siguen abiertos:** privilegio que depende del registro (hoy solo en `pre`), unirse a una transacción ya abierta y columnas empaquetadas (`16%|8%`): fuera del prototipo.
27. **`protected` dentro de una colección o parte.** **Resuelto:** se aplica a los campos y referencias de esas filas (probado con `Cotizacion.lineas.precio`); cualquier construcción no admitida en un bloque es 111.
28. **`next()` concurrente.** **Mitigado** con `SELECT … FOR UPDATE` (P20); sigue provisional.
29. **Limitaciones conocidas del prototipo (código frente a esta especificación):** `like`/`starts` no escapan `%` ni `_` (§11.1); `recalc()` de la clase JS no calcula las partes (§14); un `rise_error` en un gancho pierde su código y responde 211 (§8.3). Resueltas en el código el 2026-12-17 (validadas con un modelo de prueba): `set`/`require`/`check` en `read`/`list`/`blank`/`delete` y `scope`/`newer` fuera de `save` dan 111; dentro de un bloque de referencia solo se admiten miembros y `key` (lo demás, 111); `next()` en un `virtual` da 120; `replace` sustituye también `set`/`require`/`check`; `newer` valida que el campo exista (104).
