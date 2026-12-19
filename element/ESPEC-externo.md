# Bases ajenas en la extensión `element` (D82, D86–D88)

Especificación de las construcciones para trabajar sobre una base de datos que no sigue los patrones de Induxsoft. Todo vive en la capa de la extensión (`element`): **install-model, dbgen y el motor de Devkron no cambian** y nunca reciben un modelo externo.

## 1. Qué ve el usuario (consola de DevEnv)

Al conectar una base ajena, la consola hace la ingeniería inversa y pregunta una sola cosa:

| Opción | Efecto sobre las tablas existentes | Tablas nuevas |
|---|---|---|
| **Agrega campos de control donde haga falta** | Se agregan las columnas `sys_` que falten (solo nulas o con valor por omisión) | En la misma base, con los patrones de Induxsoft |
| **No modifiques lo existente** | No se alteran; se escribe en ellas hasta donde lo permitan sus llaves | Igual |
| **Solo lectura** | Solo se leen | Igual; todo lo nuevo va en tablas propias |

- La opción se puede cambiar después desde la consola.
- Pasar a una opción más abierta aplica los cambios.
- Pasar a una más cerrada solo deja de usar lo agregado: nunca se borra.
- El mapeo por tabla no se muestra: lo infieren la ingeniería inversa y Vika, y queda editable en el modelo.

## 2. El modelo central

- Uno por conexión de Devkron (`nombre@grupo`), guardado en la consola.
- Lleva huella (sha256 del catálogo leído) y fecha.
- Varios sitios con la misma conexión lo comparten.
- El `element` de cada proyecto se escribe sobre él y es individual.

«Volver a leer la base» compara la huella. Si cambió, dice qué tablas y columnas cambiaron y qué proyectos usan esas tablas.

## 3. Sintaxis

Como en todo DDM, los nombres y valores van entre comillas dobles (así se escribe y así lo produce la ingeniería inversa). La sintaxis está en `src/element.dkh` (sección «Bases ajenas»).

### 3.1 Modelo externo y su política
```
#include "ddm.dkh"
#include "element.dkh"
model "erp_cliente" external control add        // agrega campos de control
model "erp_cliente" external control none       // no modifica lo existente
model "erp_cliente" external readonly           // solo lectura
```

### 3.2 Entidad externa
La entidad describe la tabla tal como existe, con sus nombres reales.
```
entity "clientes" external
{
    @"id_cliente" int key autoincrement
    @"rfc" string(13) unique
    @"estatus" string(1)
    @"fecha_mod" datetime
    map "sys_pk" = "id_cliente" auto
}
```
Excepción por tabla a la política del modelo, en la declaración: `entity "clientes" external control add`, `… external control none` o `… external readonly`.

### 3.3 Mapeo de campos de control
```
map "sys_pk"        = "id_cliente" auto                  // autonumérico o identity
map "sys_pk"        = "id" by sequence "gen_clientes"    // secuencia o generador (PostgreSQL, Firebird, SQL Server)
map "sys_pk"        = "clave" by input                   // la captura el usuario; element la exige al dar de alta
map "sys_pk"        = "serie, folio" by input            // llave compuesta (también ("serie", "folio"))
map "sys_pk"        = "id" by max                        // solo declarado a mano; element reintenta si choca
map "sys_guid"      = "rfc"                              // clave de negocio para intercambio
map "sys_recver"    = "fecha_mod"                        // versión por fecha de modificación
map "sys_deleted"   = "estatus" when "B"                 // baja lógica con valor
map "sys_dtcreated" = "fecha_alta"
map "sys_timestamp" = "fecha_mod"
map "sys_user"      = "usuario"
map "sys_lastuser"  = "usuario_mod"
```

Referencia de una tabla propia a una externa (sin llave foránea en la base, §4):
```
entity "nota_cliente" : "TableModel"
{
    @"id_cliente" int required
    link "id_cliente" to "clientes"
}
```

**Cómo genera la llave la ingeniería inversa** (nunca `by max`):

| Lo que encuentra en la base | Lo que escribe |
|---|---|
| autonumérico o identity | `auto` |
| secuencia por omisión, o generador más disparador `BEFORE INSERT` (incluido el par que crea Devkron en Firebird 2.5) | `by sequence` |
| nada que la genere | `by input` |

### 3.4 Resolución por campo
Para cada campo de control, en este orden:
1. **mapeado** a una columna existente;
2. **agregado**, si la política es `control add`;
3. **ausente**: la función que depende de él se apaga y el validador lo avisa.

| Campo | Función que depende de él | Si está ausente |
|---|---|---|
| `sys_pk` | identidad del renglón, detalle, REST | **no puede faltar**: sin llave primaria la tabla queda `readonly` |
| `sys_recver` | concurrencia optimista | se guarda sin comprobar la versión |
| `sys_guid` | intercambio y sincronización | sin clave de intercambio |
| `sys_deleted` | baja lógica | solo baja física (si la política lo permite) |
| `sys_dtcreated` / `sys_timestamp` | fechas de auditoría | no se registran |
| `sys_user` / `sys_lastuser` | usuario de auditoría | no se registra |

## 4. Reglas
- **Agregar** solo añade columnas nulas o con valor por omisión; nunca borra ni cambia tipos.
  - Antes de agregar se verifica el permiso de `ALTER` del usuario de la conexión. Si no lo tiene, se avisa y queda `control none`.
  - La consola muestra el script y avisa que el software antiguo que usa `INSERT` sin columnas o `SELECT *` puede afectarse.
  - Genera el script de reversa, que no se aplica: va a la lista «Para eliminar».
  - En tablas grandes, agregar una columna puede bloquear la tabla un rato: solo se documenta.
- `element` llena los campos agregados en los renglones que escribe. Un `sys_guid` vacío de un renglón que insertó otro sistema se llena la próxima vez que `element` lo escriba.
- Las tablas nuevas siempre heredan las abstracciones de Induxsoft. El validador de Vika rechaza una tabla nueva que no las herede.
- Las tablas propias **no declaran llaves foráneas** hacia tablas externas: impedirían que el sistema del cliente borre sus renglones. La referencia es lógica y `element` la valida al escribir.
- **Concurrencia con el sistema original:** un `sys_recver` agregado solo protege entre usuarios de `element`. Se prefiere mapearlo a una fecha de modificación que el otro sistema ya mantenga. Es una limitación documentada.
- **Firebird:** igual que el adaptador de Devkron 2 (`FbCompat.cs`).
  - Identificadores sin comillas: Firebird los guarda en mayúsculas y el lector los devuelve en minúsculas.
  - Nombres de más de 31 caracteres antes de la 4.0: se recortan con huella.
  - En 2.5, generador más disparador para `sys_pk`.
- **Nombres externos:** se conservan tal como están en la base. Cuando el motor lo requiere, se citan.

## 5. Implementación (dkl-ddm 1.1.0, 2026-12-19)

| Parte | Dónde | Estado |
|---|---|---|
| Sintaxis | `src/element.dkh` («Bases ajenas») | `external`, `control add\|none`, `readonly`, `map` (`auto`, `by sequence`, `by input`, `by max`, `when`) y `link` |
| Resolución por campo (§3.4) | `src/element.loader.dkh` (`elem.__ext_table`, `elem.__ext_struct`, `elem.__ext_links`) | mapeado → columna `sys_` que ya existe (agregada) → ausente; la tabla guarda en `absent` lo que falta |
| Escritura | `src/element.engine.dkh` (`elem.__ext_write_cols`, `elem.__ext_insert`, `elem.__ext_check_recver`) | llena lo mapeado o agregado (`sys_timestamp`, `sys_dtcreated`, `sys_user`, `sys_lastuser`, `sys_guid` generado si no está mapeado, también en renglones que insertó otro sistema); llave por secuencia, captura o máximo; versión numérica o por fecha (se compara como texto `aaaa-mm-dd hh:mm:ss`; el documento la lleva con el nombre de su columna); baja lógica con valor (`<> 'B'` al listar) |
| Solo lectura | `elem.run`, `elem.__write`, `elem.__delete_row`, `elem.__resolve_refs` | error **215** (HTTP 403) al escribir en una tabla `readonly`, sin llave primaria, o con llave de texto o compuesta |
| Ingeniería inversa externa | `src/dbm.external.dkl`, `dbgen db=<qn> out=<f.ddm> external=add\|none\|readonly` | solo `map "sys_pk"`: `auto` (autonumérico o identity), `by sequence` (secuencia por omisión de PostgreSQL; generador + disparador `BEFORE INSERT` de Firebird), `by input` (nada, o llave compuesta); nunca `by max`; sin llave: comentario |
| Campos de control | `src/element.control.dkl db=<qn> model=<f.ddm> [aplicar=1]` | solo columnas que aceptan nulos (`VARCHAR(50)`, `INTEGER`, `DATETIME`/`TIMESTAMP`); permiso de `ALTER` por tabla (MySQL: privilegios de usuario, esquema y tabla; PostgreSQL: dueño; SQL Server: `HAS_PERMS_BY_NAME`; Firebird: dueño, `SYSDBA` o `RDB$ADMIN`); script de reversa que nunca se aplica; las tablas sin llave no se proponen |
| Validador | `src/element.validar.dkl` | **141** (error): tabla propia con `ref:` hacia una externa; **142** (aviso): tabla externa de solo lectura y por qué; **143** (aviso): campos de control ausentes y qué se apaga |
| Motor de la conexión | `elem.config` | toma el motor de la conexión (`dba.getconnection`); antes siempre `MY_SQL` salvo que se fijara `cfg.engine` |

Errores nuevos: **140** (carga: `map` fuera de una entidad externa, campo de control desconocido o repetido, sin columna, varias columnas fuera de `sys_pk`, política desconocida), **141**, **215**; avisos **142** y **143**.

**Pendiente (limitaciones de esta versión):**
- Escribir en tablas con llave de **texto** o **compuesta** (`by input`): la identidad del motor es numérica. Se leen (list, read por clave y como colección o referencia) y quedan de solo lectura con aviso 142.
- `by max` en PostgreSQL: si la llave choca, la transacción queda abortada y no hay reintento (en los demás motores reintenta 3 veces).
- La concurrencia con el sistema original depende de que este mantenga la fecha mapeada a `sys_recver` (limitación documentada en §4).
- Firebird 2.5 y nombres de más de 31 caracteres: no se probaron (el laboratorio es Firebird 4.0).

Pruebas: `pruebas/externo/correr-externo.sh <lab> <cargar.sh>` (bases de muestra «ajena» sin `sys_` en los 4 motores, las tres políticas, tabla propia con `link`, validador).
