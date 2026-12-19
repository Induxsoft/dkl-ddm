#!/usr/bin/env python3
"""ddl2json.py — convierte el DDL de dbgen (postgresql, firebird, sqlserver) en una lista JSON de sentencias
para ejecutar.dkl, y antepone los DROP TABLE de las tablas del modelo (en orden inverso).
Uso: ddl2json.py <fmt> <entrada.sql> <salida.json>
Ajustes (defectos del generador, ver informe):
  sqlserver: VARCHAR(65535) y VARCHAR(16777215) (memo, mmemo) no existen en SQL Server -> VARCHAR(MAX).
  sqlserver: un índice único admite un solo NULL en SQL Server (en MySQL, PostgreSQL y Firebird, muchos):
             los UNIQUE de columnas que admiten NULL pasan a índices únicos filtrados (WHERE col IS NOT NULL).
"""
import json, re, sys
fmt, src, dst = sys.argv[1:4]
txt = open(src, encoding='utf-8-sig').read()
lines = [l for l in txt.splitlines() if not l.strip().startswith('--')]
txt = '\n'.join(lines)
if fmt == 'sqlserver':
    # quita el bloque de creación de la base y el USE (la conexión ya apunta a la base de prueba)
    txt = re.sub(r'IF NOT EXISTS[\s\S]*?END\s*', '', txt)
    txt = re.sub(r'^\s*USE\s+\S+;\s*$', '', txt, flags=re.M)
    txt = txt.replace('VARCHAR(65535)', 'VARCHAR(MAX)').replace('VARCHAR(16777215)', 'VARCHAR(MAX)')
stmts = [s.strip() for s in txt.split(';') if s.strip()]
if fmt == 'sqlserver':
    extra = []
    fixed = []
    for st in stmts:
        m = re.match(r'CREATE\s+TABLE\s+(\S+)\s*\(', st, re.I)
        if m:
            t = m.group(1)
            def col(mm):
                extra.append('CREATE UNIQUE INDEX ux_%s_%s ON %s (%s) WHERE %s IS NOT NULL' % (t, mm.group(2), t, mm.group(2), mm.group(2)))
                return mm.group(1) + mm.group(3)
            st = re.sub(r'(^\s*(\w+)\s+[^,\n]*?)\s+UNIQUE(\s*,?\s*$)', lambda mm: mm.group(0) if 'NOT NULL' in mm.group(1) else col(mm), st, flags=re.M)
        m = re.match(r'CREATE\s+UNIQUE\s+INDEX\s+\S+\s+ON\s+\S+\s*\(([^)]*)\)\s*$', st, re.I)
        if m:
            st = st + ' WHERE ' + ' AND '.join(c.strip() + ' IS NOT NULL' for c in m.group(1).split(','))
        fixed.append(st)
    stmts = fixed + extra
# la conexión ya apunta a la base de prueba: fuera CREATE DATABASE y USE (mysql)
stmts = [s for s in stmts if not re.match(r'(CREATE\s+DATABASE|USE\s)', s, re.I)]
tables = []
for s in stmts:
    m = re.match(r'CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([`"\[]?)([^\s`"\[\](]+)', s, re.I)
    if m:
        tables.append(m.group(2))
drops = []
for t in reversed(tables):
    q = {'postgresql': '"%s"', 'firebird': '"%s"', 'sqlserver': '[%s]', 'mysql': '`%s`'}[fmt] % t
    drops.append({'sql': 'DROP TABLE ' + q, 'ignore': 1})
out = drops + [{'sql': s, 'ignore': 0} for s in stmts]
json.dump(out, open(dst, 'w'), ensure_ascii=False, indent=0)
print(len(drops), 'drop,', len(stmts), 'sentencias')
