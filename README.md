# Devkron Data Model (DDM)
Dialecto y herramientas para diseñar y generar estructuras de bases de datos relacionales

## Contexto
Al definir modelos de bases de datos relacionales generalmente se emplean dos clases de herramientas:

* CASE con una pesada interfaz de usuario y que requiere mucho trabajo para detallar a través de diagramas, adecuadamente los objetos y poder generar a partir de ellos el SQL DDL o bien,
* directamente SQL DDL o una aplicación de DBA con interfaz de usuario que lo genere con la desventaja del fuerte acoplamiento al motor de bases de datos.

## Necesidad
Una manera simple de definir estructuras relacionales a través de archivos de texto (código fuente) que no requiera herramientas con interfaz de usuario, 
que sea independiente del motor de bases de datos, que pueda generar el SQL DDL y que no tenga una sintaxis tan ofuscada como el SQL, ni laboriosa como 
el XML o el JSON.

## Solución
Aprovechando las características de definición de sintaxis de Devkron Language, se definió un dialecto declarativo que expresa en nuestra opinión, con claridad y simplicidad los 
objetos y sus relaciones, además de adicionar características como la herencia de abstracciones.

## Dialecto
DDM se basa en los siguientes conceptos:

### Modelo
Es un conjunto de abstracciones y entidades

### Abstracción
Es un modelo de tabla que no se implementará físicamente pero que incluye definiciones de columnas o índices que podrán heredar las entidades descendientes.

### Entidad
Es la definición de una tabla física e incluye columnas e índices

```
#include "ddm.dkh" // Los patrones de sintaxis de DDM

model "nombre del modelo"
{
  abstract "nombre_de_la_abstracción"
  {
    @"nombre_de_una_columna" tipo_de_datos atributos...
    ...
  }
  
  entity "nombre_de_la_entidad" : abstracción_de_la_abstracción_de_la_que_desciende // (opcional)
  {
    ... definiciones de columnas ...
  }
}
```

Una entidad puede descender de 0 o hasta 5 abstracciones.

#### Ejemplo
```
#include "ddm.dkh"
model "CRM Sales"
{
    abstract "induxsoftTableModel"
    {
        @"sys_pk" int key autoincrement
        @"sys_guid" string(32) unique required
        @"sys_dtcreated" datetime required
        @"sys_timestamp" datetime required
        @"sys_recver" int
        @"sys_deleted" bool
        @"sys_lock" int
        @"sys_info" string(32)
        @"sys_user" string(32)
    }

    abstract "induxsoftEnumModel"
    {
        @"id" int key 
        @"const" string(150)
    }

    entity "tabla_solita" //Una tabla de que no desciende de ninguna abstracción
    {
      @"campo1" string(10) key 
      @"campo2" int
    }
    
    entity "tuser" : "induxsoftTableModel"
    {
        @"userid" string required unique
        @"username" string(250) required
    }

    entity "domicilio" : "induxsoftTableModel"
    {
        @"codPos" string 
    }
    entity "agente" : "induxsoftTableModel"
    {
        @"codigo" string(15) required unique
        @"nombre" string(150) required unique
        @"uf_iuser" int ref:"tuser" ["sys_pk"] unique

        @"codnomina" string(50)
        @"email" string(50)
        @"notas" string(2048)
        @"pcomision" decimal(18,8)
        @"telefono" string(150)
        @"domicilio1" int ref:"domicilio" ["sys_pk"]
        @"uf_sys_baja" bool
        
        index "indice1" unique
        {
            field "uf_iuser"
            field "nombre" desc
        }
    }

    entity "cmdedocivil" : "induxsoftEnumModel" { }
    entity "cmdsexo" : "induxsoftEnumModel" { }

    entity "ctpersona" : "induxsoftTableModel"
    {
        @"descripcion" string(50)
    }
    entity "ciudad" : "induxsoftTableModel"
    {
        @"codigo" string(8)
    }
    entity "pais" : "induxsoftTableModel"
    {
        @"codigo" string(8)
    }
    entity "persona" : "induxsoftTableModel"
    {
        @"nombre" string(150) required
        // @"telefono" string(15)
        @"email" string(100)

        @"apellido1" string(50) required
        @"apellido2" string(50)
        @"autoid" string(150)
        @"codigo" string(32)
        @"codpostal" string(10)
        @"colonia" string(100)
        @"domicilio" string(255)
        @"email2" string(100)
        @"fnacimiento" date 
        @"msn" string(100)
        @"notas" memo
        @"skype" string(100)
        @"sys_guid_contacto" string(32)
        @"tel_casa" string(80)
        @"tel_movil" string(80)
        @"tel_trabajo" string(80)
        @"tratamiento" string(10)
        @"tel_movil" string(80)
        @"edocivil" int ref:"cmdedocivil" ["id"] 
        @"sexo" int ref:"cmdsexo" ["id"]
        @"icategoria" int ref:"ctpersona" ["sys_pk"] required
        @"iciudad" int ref:"ciudad" ["sys_pk"]
        @"iejecutivo" int ref:"agente" ["sys_pk"]
        @"nacionalidad" int ref:"pais" ["sys_pk"]
    }

    entity "ctorganizacion" : "induxsoftTableModel"
    {
        @"descripcion" string(50)
    }
    entity "organizacion" : "induxsoftTableModel"
    {
        @"nombre" string(150) unique required

        @"codigo" string(32)
        @"codpostal" string(10)
        @"domicilio" string(255)
        @"email" string(100)
        @"fax" string(80)
        @"nomcomercial" string(150)
        @"notas" memo
        @"sys_guid_cliente" string(32)
        @"sys_guid_otro" string(32)
        @"sys_guid_proveedor" string(32)
        @"tel1" string(80)
        @"tel2" string(80)
        @"tel3" string(80)
        @"website" string(150)

        @"icategoria" int ref:"ctorganizacion" ["sys_pk"] required
        @"iciudad" int ref:"ciudad" ["sys_pk"]
        @"iejecutivo" int ref:"agente" ["sys_pk"]
        @"nacionalidad" int ref:"pais" ["sys_pk"]
    }

    entity "sales_pipeline_stage" : "induxsoftTableModel"
    {
        @"ref_pipeline" ref:"sales_pipeline" required
        @"sequence" int required    //El número de secuencia de las etapas en el pipeline
        @"name" string(50) required
        @"probability" decimal(4,1)
        @"stuck_in_days" int
    }

    entity "sales_pipeline" : "induxsoftTableModel"
    {
        @"name" string(50)
        @"probability" bool
    }
}
```

### Alternar verificación de compatibilidad

* wide compatibility (predeterminado)
* strict compatibility

### Definición de columnas
Las columnas se definen dentro del cuerpo de las entidades o abstracciones.

La sintaxis es: ```@"nombre_columna" tipo atributo1 atributo2 atributo3```

tipo es alguna de los siguientes:

* bool 
* int 
* datetime
* date
* time
* decimal(precisión, escala)
* string(tamaño)
* memo
* mmemo
* lmemo

Los atributos (son opcionales y) pueden ser los siguientes:

* unique - Valores de clave única
* required - No se admiten nulos 
* autoincrement - El valor se incrementa automáticamente por parte del motor
* key - Es el campo de clave primaria

Las claves foráneas se indican con la sintaxis:

Sintaxis simplificada de definición de referencia que dejará al generador la inferencia del tipo y campo clave de la tabla referida.
```@"nombre_columna" ref: "entidad_referenciada"```

Sintaxis completa en donde explícitamente se indica el tipo de la columna y el nombre del campo clave referido
```@"nombre_columna" tipo ref: "entidad_referenciada" [campo_clave_referido]```

### Definición de índices
Los índices se definen dentro del cuerpo de las entidades o abstracciones

```
  index "indice1" unique //modificador opcional unique para indicar que es un índice de clave única
  {
    field "campo1"
    field "campo2" desc // Modificador de orden del campo del índice
  }
```

## Instalación de las herramientas de DDM
Simplemente coloque en la carpeta de binarios de Devkron (o en la raíz de Devkron de V12) los archivos de la carpeta `src` de este repositorio.

Los archivos incluidos son:

* `ddm.dkh` - Las definiciones de sintaxis
* `dbgen.dkl` - El generador de código de primer paso, la comparación de modelos y la ingeniería inversa
* `gen_mysql.dkl`, `gen_sqlserver.dkl`, `gen_postgresql.dkl`, `gen_firebird.dkl` - Generadores de segundo paso por motor (y sus `gen_*_json.dkl`)
* `ddm.mysql.dkl`, `ddm.sqlserver.dkl`, `ddm.postgresql.dkl`, `ddm.firebird.dkl` - Funciones de generación de SQL de cada motor
* `install-model.dkl` - Instalador de modelos (DDM); con motores distintos de MySQL usa `install-model.sqlserver.dkl`, `install-model.postgresql.dkl` o `install-model.firebird.dkl`
* `dbm.dkl`, `dbm.reverse.dkl`, `ddm.json.dkl` - Bitácora de modelos, ingeniería inversa y comparación (los usan los anteriores)
* `dbm.external.dkl` - Ingeniería inversa como modelo **externo** de `element` para bases ajenas: `dbgen db=<conexión> out=<archivo.ddm> external=add|none|readonly` (desde 1.1.0; ver `element/ESPEC-externo.md`)
* `element.dkh`, `ddm-element.dkh`, `element.*.dkh`, `element.client.js`, `chart.umd.min.js`, `element.validar.dkl` - La extensión `element` (ver más abajo)
* `element.control.dkl` - Campos de control para una base ajena: propone (y con `aplicar=1` agrega) las columnas `sys_` que falten, solo con nulos, tras verificar el permiso de `ALTER`; genera la reversa sin aplicarla (desde 1.1.0)
* `dkl-ddm.version` - Versión de esta distribución (1.4.3) (la revisa la consola del entorno de desarrollo, DevEnv)
* `pack.manifest` - Manifiesto para la distribución de V12 (id `dkl-ddm`, sin `installable`). `deployv12` lo guarda como `_deployed/<md5 de la fuente>/dkl-ddm.manifest` y no lo deja en la raíz

### Versiones y distribución con V12
dkl-ddm se distribuye con V12 como parte de `core` (`dkl-ddm.zip`, armado de `src/`). `updatev12` lo despliega en la raíz, antes que los paquetes, cuando la `version` de `manifest.json` de la fuente es mayor que la del `dkl-ddm.manifest` local, y así todos los paquetes se instalan con el mismo DDM.

Cada cambio publicado sube **juntos** `version` de `src/pack.manifest` y `src/dkl-ddm.version` (mismo número, V.x.y). Si no sube, el empaquetador no lo publica y las raíces existentes no lo reciben. Después de copiarlo hay que reiniciar los FastCGI de la raíz, que guardan en caché lo incluido.

Los paquetes no deben llevar copias de estos archivos (ni `_elem/`): declaran `dkl-ddm` en `requires` con la versión mínima que necesitan.

| Versión | Qué trae |
|---|---|
| 1.9.0 | **`lookup` y `column` en los `param` de igualdad de `report`** (de un nombre al código): `param "producto" string title "…" lookup "ventas.productos_buscar" [column "codigo"]`. El valor sale de la primera columna del buscador (o de `column`) y el nombre, de la segunda (o la primera que no sea `column`). `lookup` en `range`/`date` y `column` sin `lookup` son 124 al cargar; el buscador puede estar en otro paquete. **`elem.lookup(cfg, informe, params)`** convierte los nombres antes de ejecutar: `{status: resolved|options|none, params, lookups}`, con las reglas código igual, uno solo, uno y solo uno con el nombre exacto, varios = opciones, ninguno; sin buscador o sin su privilegio, tal cual. El buscador se pide al puntero **`cfg.lookup`** (como `authorize`) o, sin él, al modelo cargado. `elem.lookup_one` para un buscador dado. `column` que el buscador no trae: **225** con las que sí trae. **`elem.report` no cambia** y, sin `lookup`, la forma canónica tampoco ([ESPEC](element/ESPEC-report-dashboard.md) §3.10; `pruebas19.dkl` en los 4 motores). |
| 1.8.3 | Un `range` (y el `period` de un tablero) también acepta una lista de dos fechas, `["aaaa-mm-dd","aaaa-mm-dd"]` (desde y hasta); antes respondía un error interno («field.exist … El tipo del objeto no es válido»). Una lista con otro número de elementos es **218** con un mensaje que pide las dos fechas. [ESPEC-report-dashboard §9.3](element/ESPEC-report-dashboard.md). |
| 1.8.2 | `report … from sql` en MySQL: las columnas ya no fallan con «Failed to enable constraints» cuando la consulta trae expresiones que MySQL declara no nulas (`IFNULL(x,'…')`, `IF(…,'a','b')`). Con `group`/`measure` el informe fallaba siempre; sin ellos, un resultado vacío salía sin `columns`, `measures` ni `totals` (`ventas.utilidad_producto`, `ventas.comparativo` y otros 7 de `ventas`). La consulta de columnas lleva la subconsulta con `LIMIT 0` (no se ejecuta). Los demás motores no cambian. [ESPEC-report-dashboard §3.7](element/ESPEC-report-dashboard.md). |
| 1.8.1 | Con `report_limit`, si los grupos caben en `report_max_rows` se traen todos en la consulta de siempre y los totales se suman de ellos: el corte ya no hace más consultas que el informe completo (un año de ventas netas con `limit` 200 tardaba 13.6 s contra 5.5 s completo). Solo si pasan de ahí se corta en el SQL. La misma respuesta. [ESPEC-report-dashboard §3.9](element/ESPEC-report-dashboard.md). |
| 1.8.0 | **Informes con muchos renglones.** `report of element` une solo las referencias que usa (grupos, medidas, `where`, parámetros, `having`, orden y alcance del elemento); solo se quitan uniones a la llave de su entidad, así que los renglones no cambian. `cfg.report_limit` (corte pedido, en el SQL): `totals` y `count` siempre de todo, más `truncated` y `rows_total`; con corte no aplica el 217. También en `from sql` y en las tablas y gráficas de un tablero (los indicadores, con todo). Sin `report_limit`, la misma respuesta que 1.7. Armado de renglones sin llamadas por celda (un 30 % menos de tiempo con decenas de miles de renglones). [ESPEC-report-dashboard §3.9](element/ESPEC-report-dashboard.md). `dbext` 1.8.0 lo usa (`limit`). |
| 1.5.0 | **Validador:** `folio` sin índice único que lo respalde es error **132** (aviso 144 en tabla externa); `compute` que usa su propio campo u otro declarado después en el mismo nivel es **133** (cubre los ciclos); líneas correctas en errores de entidad, claves, repetidos (segunda aparición) y mensajes sin nombre citado. El cargador no cambia: todo modelo que cargaba sigue cargando. **Motor:** un alta cuyo folio asignó el motor y que choca por el índice único de ese folio o por un interbloqueo se deshace y responde **224** (HTTP 409) «Operación simultánea rechazada, por favor reintente»; sin reintento automático. **`POST /_report`:** solo `of element`, de elementos en `cfg.elements` y con la `action` de su `list`; `of entity` es 403 (`elem.report_json` desde DKL no cambia). `dkl-ddm_qa` T016–T018. |
| 1.4.2 | Un sitio que usa `element.crudl.dkh` sin `element.v12.dkh` (base propia) vuelve a funcionar: en 1.4.0 y 1.4.1 daba «elem.v12.setup no reconocida». Sin cambios de sintaxis. Use esta versión, no 1.4.0 ni 1.4.1 |
| 1.4.3 | `where "sys_deleted" = 0` (y `sys_deleted` dentro de una expresión de `where`), también con `delete physical`; en V12, `folio … mask "FXCA047"` toma la máscara de esa variable; con `delete logical`, el folio ya no repite el de un registro marcado (chocaba con el índice único) |
| 1.4.1 | Los eventos `pre_/pos_/ext_` de V12 solo se conectan con `@elem_events = 1`, que pone `element.v12.entry.dkh`: con 1.4.0, un sitio con base propia que usa `element.crudl.dkh` fallaba en las operaciones con `action` (no hay `dbr.apps`). `default "x" = "otra_columna"` en una colección ya no falla al cargar. Sin cambios de sintaxis |
| 1.4.0 | `element` declara lo que pedía ganchos en el Atlas de elementos (D110). **Reglas:** `require`/`check` en `delete`, `check` por renglón, `protected … on/when`, `only`, `folio … optional` y `mask`, `readonly`, `where`, `fixed … in`, `own`, `json`, `attachment`, clave de colección por la columna de enlace y clave propia en tablas sin `sys_pk`. **Mini lenguaje:** `null`, `isnull`, `user()`, `var()`, `input.`, `previous.`, rutas por referencia, agregados con expresión y condición, `concat`, `upper`, `lower`, `trim`, `padleft`, `padright`, `addDays`, `if` con texto. **Informes:** `report … from sql` (D113). **Configuración:** `cfg.user`, `cfg.var`, `cfg.mask`, `cfg.owners`, `cfg.events` y `cfg.attachment`; el adaptador de V12 las trae y dispara los eventos `pre_/pos_/ext_` de cada acción. Errores 126, 127, 219–223 y advertencia 403. **Cambios de comportamiento:** un `set`, `require` o `check` en `read`/`list`/`blank` (antes se ignoraba) es 111; un `require`/`check` en `delete` (antes se ignoraba) ahora corre; un paquete V12 que ya disparaba los eventos de su acción en un gancho debe quitarlo o poner `@elem_events = 0` (solo aplica a los que usan `element.v12.entry.dkh`); un elemento inexistente por HTTP es 404 (era 500); un error de Devkron `{1}` ya no sale como estado HTTP 1. `install-model` y `dbgen` no cambian ([ESPEC](element/ESPEC.md) §3.18–§3.23, §4.4.1, §7.1, §8.6). |
| 1.3.1 | Corrige el error 500 de los tableros bajo FastCGI a partir de la segunda petición (`elem.__rc_type`: «no es un ensamblado»): la referencia a `Devkron.Ext.Threads.dll` de la caché de resultados era local de la función y ahora es global. Sin cambios de sintaxis |
| 1.3.0 | `report` y `dashboard` salen de `element`: son modelos de vista al nivel de `model` (`report … of element\|entity`, `param` de rango, fecha e igualdad, `dashboard` con `period`, `kpi` por expresión con aritmética de periodos), plan del tablero, `elem.report`/`elem.dashboard`/`elem.kpi`, caché y límites de tiempo y renglones, rutas `_report` y `_dashboard`, y XML de vocabulario cerrado (`formato=xml`, `element.xml.dkh`) ([ESPEC-report-dashboard.md](element/ESPEC-report-dashboard.md)). **No compatible** con los `report`/`dashboard` dentro de `element` de 1.2 (error 111; `element/herramientas/migrar-vistas.py` los migra). `install-model` y `dbgen` no cambian. |
| 1.2.0 | `element`: `expose` y `hide` para declarar perspectivas de una misma tabla (por ejemplo, una API) sin exponer columnas internas ([ESPEC §3.17](element/ESPEC.md)); errores 112 y 113. Aditiva: `install-model` y `dbgen` no cambian. |
| 1.1.0 | `element` sobre bases ajenas (`external`, `control`, `readonly`, `map`, `link`), `dbgen external=` y `element.control.dkl` ([ESPEC-externo.md](element/ESPEC-externo.md)). |
| 1.0.1 | `pack.manifest`: se distribuye con el núcleo de V12. |

## Motores de base de datos

| Motor (Devkron) | `dbgen fmt=` | `install-model` | Ingeniería inversa | Capa de consultas de `element` |
|---|---|---|---|---|
| `MY_SQL` | `mysql` | sí (`install-model.dkl`) | sí | sí |
| `SQL_SERVER` | `sqlserver` | sí (`install-model.sqlserver.dkl`) | sí | sí |
| `POSTGRE_SQL` | `postgresql` | sí (`install-model.postgresql.dkl`) | sí | sí |
| `FB_SQL` (Firebird 4 o posterior) | `firebird` | sí (`install-model.firebird.dkl`) | sí | sí |

Lo que generan MySQL y SQL Server no cambió al agregar PostgreSQL y Firebird: el SQL de 105 modelos `.ddm` oficiales se comparó byte a byte antes y después.

Tipos de DDM en cada motor:

| DDM | MySQL | SQL Server | PostgreSQL | Firebird |
|---|---|---|---|---|
| `bool` | `BOOL` | `BIT` | `SMALLINT` (0/1) | `SMALLINT` (0/1) |
| `int` | `INT` | `INT` | `INTEGER` | `INTEGER` |
| `string(n)` | `VARCHAR(n)` (`TEXT` si n > 4096) | `VARCHAR(n)` | `VARCHAR(n)` | `VARCHAR(n)` (`BLOB SUB_TYPE TEXT` si n > 4096) |
| `memo`, `mmemo`, `lmemo` | `TEXT`, `MEDIUMTEXT`, `LONGTEXT` | `VARCHAR(65535)`, `VARCHAR(16777215)`, `VARCHAR(MAX)` (*) | `TEXT` | `BLOB SUB_TYPE TEXT` |
| `decimal(p,s)` | `DECIMAL(p,s)` | `DECIMAL(p,s)` | `DECIMAL(p,s)` | `DECIMAL(p,s)` |
| `datetime`, `date`, `time` | `DATETIME`, `DATE`, `TIME` | `DATETIME`, `DATE`, `TIME` | `TIMESTAMP`, `DATE`, `TIME` | `TIMESTAMP`, `DATE`, `TIME` |
| `tinyint`, `float`, `double` | tal cual | tal cual | `SMALLINT`, `REAL`, `DOUBLE PRECISION` | `SMALLINT`, `FLOAT`, `DOUBLE PRECISION` |
| `blob`, `longblob` | tal cual | tal cual | `BYTEA` | `BLOB SUB_TYPE BINARY` |
| `autoincrement` | `AUTO_INCREMENT` | `IDENTITY(1,1)` | `GENERATED BY DEFAULT AS IDENTITY` | `GENERATED BY DEFAULT AS IDENTITY` |

(*) SQL Server no admite `VARCHAR` de más de 8000: `dbgen` conserva su salida histórica y `install-model.sqlserver.dkl` ejecuta esos tipos como `VARCHAR(MAX)`.

Otras diferencias:

* Identificadores: MySQL entre acentos graves; SQL Server sin comillas; PostgreSQL entre comillas dobles tal como vienen (en minúsculas, por convención); Firebird entre comillas dobles y en MAYÚSCULAS (equivale a escribirlos sin comillas).
* En PostgreSQL y Firebird los nombres de índice son únicos en toda la base: se generan como `<tabla>_<índice>` (si pasan de 63 caracteres se recortan con 8 caracteres de su md5).
* Firebird: una columna `key` no lleva además `UNIQUE`; un índice con alguna columna `desc` se crea `DESCENDING` completo; una fila no puede pasar de 64 KB.
* PostgreSQL y Firebird no crean la base desde el guion de `dbgen`: se crea antes y el guion se ejecuta conectado a ella.

## Ingeniería inversa (de una base existente a `.ddm`)

```
dkl dbgen db="conexion@grupo" out="modelo.ddm"            (fmt=json para el esquema de primer paso)
dkl dbgen db="conexion@grupo" schema="esquema" out="modelo.ddm"
```

Lee solo tablas: columnas, tipos, nulos, llave primaria, `unique`, índices y llaves foráneas de una columna. La salida es el `.ddm` crudo, sin interpretación: no agrega ni quita columnas (tampoco las `sys_`), no deduce abstracciones y pasa los nombres a minúsculas. En MySQL `schema` es la base (predeterminada, la de la conexión); en SQL Server y PostgreSQL es el esquema (predeterminado, el del usuario: `dbo`, `public`); en Firebird no se usa. Desde DKL: `dbm.getDDM(db, schema)` (texto) y `dbm.getSchema(db, schema)` (objeto).

## Uso de las herramientas

### Instalación de modelos (install-model.dkl)

```
dkl install-model db="mi_conexión" model="mi_modelo"
```
* `db`: Cadena con el nombre cualificado de una conexión existente.
* `model`: Es la ruta y nombre del archivo (modelo) `.ddm` o `.json` que representa la estructura de una base de datos.

Ejemplo de línea de comando para instalar un modelo ddm
```
dkl install-model "db=mibasededatos@migrupodeapps" "model=mimodelonuevo.ddm"
```
Para la instalación del nuevo modelo la herramienta trabaja con 3 tablas, `sys_model_log`, `sys_model_ddl_log` y `sys_packs`, que serán creadas en la base de datos de la cadena de conexión si no existen.

El motor se toma de la conexión: con MySQL trabaja `install-model.dkl` como siempre; con SQL Server, PostgreSQL o Firebird, `install-model.dkl` pasa el trabajo a `install-model.<motor>.dkl` (también se pueden ejecutar directo, con los mismos argumentos).

Cuando el proceso de instalación ha finalizado podra ver en:

* sys_model_log: información del modelo instalado.
* sys_model_ddl_log: información de las acciones ejecutadas (nuevas tablas, nuevas columnas, modificación de columnas, etc.)

Campos incompatibles en true
* required
* primarykey

#### Funciones

```
dkl install-model "db=mi_conexion" "action=funcion"
```
* `db`: Cadena con el nombre cualificado de una conexión existente.
* `action`: Una de las siguientes funciones.
    - infer-model: deducir el modelo en base a una aplicación (db).
    - show-model: obtener el modelo de una aplicación (db).
    - show-last-error: obtener el último error de instalación ocurrido.

Ejemplo de linea de comando para obtener el modelo de una aplicación.
```
dkl install-modell "db=mibasededatos@migrupodeapps" "action=show-model"
```

---
Acerca del proceso de generación

1. EL modelo es validado sintácticamente de acuerdo a los patrones establecidos en ddm.dkh
2. El modelo es transformado a JSON (primer paso de generación)
3. El modelo descrito en JSON produce SQL o cualquier otra salida (segundo paso de generación)

# Utilidades

## dba

Utilidad de línea de comandos para administrar conexiones y crear bases de datos.

```
./dkl dba [opción] [parámetros]
```
Opciones:

* ```show all``` Muestra todas las conexiones en el repositorio
* ```show``` Muestra la información de la conexión indicada en el parámetro ```qn```
* ```delete``` Elimina la conexión indicada en el parámetro ```qn```
* ```create database``` Crea una base de datos y su registro de conexión con la información de los parámetros ```qn``` y ```settings```
* ```create connection``` Crea un registro de conexión con la información de los parámetros ```qn``` y ```settings```

Parámetros
* ```qn``` Indica un nombre cualificado de conexión (nombreconexion@grupodeaplicacion)
* ```settings``` Indica un conjunto de valores para establecer una conexión a la base de datos, los pares clave valor deben delimitarse por comas y a su vez, cada clave y su valor se delimitan por dos puntos, para conocer las claves (parámetros de configuración conocidos) vea [Funciones de administración de conexiones](https://docs.induxsoft.net/es/devkron/Bibliotecas-de-funciones/dbr/dbr.md)

Ejemplos
```
# Mostrar todas las conexiones
./dkl dba show all

# Mostrar información de una conexión
./dkl dba show qn=miconexion@grupoapps

# Eliminar una conexión
./dkl dba delete qn=miconexion@grupoapps

# Crear una conexión a una base de datos existente
# Observe cómo está formado el parámetro settings para indicar los datos de la conexión
./dkl dba create connection qn=miconexion@grupoapps "settings=Engine:MY_SQL,Host:nombreoipdelhost,Port:3306,UserName:root, Password:12345,SslMode:0,DefaultSchema:nombrebasededatos"

# Crear una base de datos y su registro de conexión
./dkl dba create database qn=miconexion@grupoapps "settings=Engine:MY_SQL,Host:nombreoipdelhost,Port:3306,UserName:root, Password:12345,SslMode:0,DefaultSchema:nombrebasededatos"
```

## dbgen

Utilidad de línea de comandos para generar estructuras de datos.

### Generación de estructura desde DDM

Genera la estructura sql o json a partir de un archivo Devkron Data Model (DDM) y lo guarda en la ruta especificada.

```powershell
dkl dbgen src="archivo_fuente" fmt="programa_generador" out="archivo_salida"

```

- `src`: es la ruta y el nombre de un archivo en dialecto DDM
- `fmt` (opcional): es el nombre del programa generador de segundo paso, si este parámetro se omite, se producirá como salida un objeto JSON que representa la estructura como resultado de la generación de primer paso.
- `out`: es el archivo en donde se escribirán los resultados de la generación.

Ejemplo de línea de comando para generar código MySQL
```powershell
dkl dbgen src="modelo.ddm" fmt="gen_mysql.dkl" out="script.sql"
```

Ejemplo de línea de comando para generar código SQLServer
```powershell
dkl dbgen src="modelo.ddm" fmt="gen_sqlserver.dkl" out="script.sql"
```

PostgreSQL y Firebird: `fmt="postgresql"` (o `gen_postgresql.dkl`) y `fmt="firebird"` (o `gen_firebird.dkl`).

### Comparación de dos modelos y generación de actualización

```powershell
dkl dbgen a="archivo_fuente_A" b="archivo_fuente_B" c="lista,de,tablas,a,filtrar" fmt="programa_generador" out="archivo_salida"
```

- `a`: es la ruta y el nombre de un archivo json que representa la estructura como resultado de la generación de primer paso.
- `b`: es la ruta y el nombre de un archivo json que representa la estructura como resultado de la generación de primer paso.
- `c` (opcional): es una lista de nombres de tablas separadas por coma(,) las cuales serán comparadas.
- `fmt` (opcional): es el nombre del programa generador de segundo paso, si este parámetro se omite, se producirá como salida un objeto JSON que representa la estructura como resultado de la generación de primer paso.
- `out`: es el archivo en donde se escribirán los resultados de la generación.

Ejemplo de línea de comando para comparar 2 esquemas y generar nuevo código MySQL
```powershell
dkl dbgen a="esquema_a.json" b="esquema_b.json" fmt="gen_mysql.dkl" out="script.sql"
```

Ejemplo de línea de comando para comparar 2 esquemas y generar nuevo código SQLServer
```powershell
dkl dbgen a="esquema_a.json" b="esquema_b.json" fmt="gen_sqlserver.dkl" out="script.sql"
```

### Generar estructura desde una conexión

Genera la estructura DDM o JSON a partir de una conexión (qname) y lo guarda en la ruta especificada.

```powershell
dkl dbgen db="qname" fmt="ddm/json" out="archivo_salida" schema="base_de_datos"
```

- `db`: Cadena con el nombre cualificado de una conexión existente. **Requerido**
- `fmt`: Formato de salida (ddm/json). **Opcional**, si se omite se asume "ddm".
- `out`: Ruta y nombre del archivo donde se escribirá el resultado de la generación. **Requerido**
- `schema`: Nombre de la base de datos del que se desea obtener su estructura. **Opcional**, si se omite se asume la base de datos configurada en la cadena de conexión (qname).

Ejemplo de línea de comando para generar la estructura DDM a partir de una conexión.
```powershell
dkl dbgen db="miconexion@grupoapps" fmt="ddm" out="ruta/archivo.ddm"
```

Ejemplo de línea de comando para generar la estructura JSON a partir de una conexión.
```powershell
dkl dbgen db="miconexion@grupoapps" fmt="json" out="ruta/archivo.json"
```