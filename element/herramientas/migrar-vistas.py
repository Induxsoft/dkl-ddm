#!/usr/bin/env python3
"""migrar-vistas.py — saca report y dashboard de los element de un .ddm (sintaxis anterior a dkl-ddm 1.3) y los
reescribe al nivel de model con la sintaxis de ESPEC-report-dashboard.md.

Uso: migrar-vistas.py <archivo.ddm> [--prefijo P] [--corte-en CAMPO] [--periodo PERIODO] [--escribir]
  --prefijo   prefijo opaco de los nombres (por omisión, el nombre del elemento): report "P.<nombre>"
  --corte-en  campo fecha del parámetro date que reemplaza a today() en un informe (por omisión "fecha")
  --periodo   period default de los tableros (por omisión "month")
  --escribir  sobrescribe el archivo (si no, imprime el resultado)

Reglas:
  - report "<n>" [title …] dentro de element "<e>"  ->  report "<P>.<n>" of element "<e>" [title …] al nivel de model
  - filter "<ruta>" range [default "x"] [title …]   ->  param "<último segmento>" range on "<ruta>" …
  - filter "<ruta>" [title …]                        ->  param "<último segmento>" on "<ruta>" …
  - un informe que usa today() recibe param "corte" date on "<corte-en>" y today() pasa a @corte
  - kpi "<r>" measure "<m>" [compare] [title "t"]  ->  kpi "t" = "total(P.r.m)" (y con compare, otro kpi contra
    [prev(periodo)]); si el informe tiene corte, total(P.r.m[today()]) para conservar «al día de hoy»
  - chart/table "<r>" -> "<P>.<r>"; con corte, period "today()"
Lo que no reconoce lo deja igual y lo avisa en stderr.
"""
import re, sys, argparse

ap = argparse.ArgumentParser()
ap.add_argument("archivo")
ap.add_argument("--prefijo")
ap.add_argument("--corte-en", default="fecha")
ap.add_argument("--periodo", default="month")
ap.add_argument("--escribir", action="store_true")
a = ap.parse_args()

src = open(a.archivo, encoding="utf-8").read()
nl = "\r\n" if "\r\n" in src else "\n"
L = src.split(nl)

def aviso(m): print("aviso: " + m, file=sys.stderr)

out, vistas, elem, ind_elem = [], [], None, ""
i = 0
while i < len(L):
    l = L[i]
    m = re.match(r'^(\s*)(element|document)\s+"([^"]+)"', l)
    if m: elem, ind_elem = m.group(3), m.group(1)
    m = re.match(r'^(\s*)(report|dashboard)\s+"', l)
    if m and elem is not None and len(m.group(1)) > len(ind_elem):
        ind = m.group(1)
        b = [l]
        i += 1
        while i < len(L):
            b.append(L[i])
            if L[i].rstrip() == ind + "}": break
            i += 1
        i += 1
        while out and out[-1].strip() == "": out.pop()
        vistas.append((elem, ind, b))
        continue
    out.append(l)
    i += 1

if not vistas:
    print("sin report ni dashboard dentro de element: nada que migrar", file=sys.stderr)
    sys.exit(3)

# primera pasada: informes que usan today()
cortes = set()
for e, ind, b in vistas:
    m = re.match(r'\s*report\s+"([^"]+)"', b[0])
    if m and any("today()" in x for x in b[1:]): cortes.add(m.group(1))

def pref(e): return (a.prefijo or e)

res = []
for e, ind, b in vistas:
    P = pref(e)
    rel = lambda x: "\t" + x[len(ind):] if x.startswith(ind) else x
    m = re.match(r'\s*report\s+"([^"]+)"(.*)$', b[0])
    if m:
        n, resto = m.group(1), m.group(2)
        r = ['\treport "%s.%s" of element "%s"%s' % (P, n, e, resto)]
        r.append(rel(b[1]))  # {
        if n in cortes: r.append('\t\tparam "corte" date on "%s" title "Corte"' % a.corte_en)
        for x in b[2:]:
            x = rel(x)
            mf = re.match(r'^(\s*)filter\s+"([^"]+)"\s+range(.*)$', x)
            if mf:
                x = '%sparam "%s" range on "%s"%s' % (mf.group(1), mf.group(2).split(".")[-1], mf.group(2), mf.group(3))
            else:
                mf = re.match(r'^(\s*)filter\s+"([^"]+)"(.*)$', x)
                if mf: x = '%sparam "%s" on "%s"%s' % (mf.group(1), mf.group(2).split(".")[-1], mf.group(2), mf.group(3))
            if n in cortes: x = x.replace("today()", "@corte")
            r.append(x)
        res.append(r)
        continue
    m = re.match(r'\s*dashboard\s+"([^"]+)"(.*)$', b[0])
    r = ['\tdashboard "%s.%s"%s' % (P, m.group(1), m.group(2)), rel(b[1]), '\t\tperiod default "%s"' % a.periodo]
    for x in b[2:]:
        x = rel(x)
        mk = re.match(r'^(\s*)kpi\s+"([^"]+)"\s+measure\s+"([^"]+)"(\s+compare)?(?:\s+title\s+"([^"]*)")?\s*$', x)
        mc = re.match(r'^(\s*)(chart|table)\s+"([^"]+)"(.*)$', x)
        if mk:
            sp, rn, me, cmp_, t = mk.groups()
            t = t or (rn + "." + me)
            ref = "%s.%s.%s" % (P, rn, me)
            if rn in cortes: ref += "[today()]"
            r.append('%skpi "%s" = "total(%s)" format money' % (sp, t, ref))
            if cmp_:
                if rn in cortes: aviso("compare sobre un informe con corte (%s): se omite la comparación" % rn)
                else: r.append('%skpi "%s contra el periodo anterior" = "total(%s) / total(%s[prev(periodo)]) - 1" format percent' % (sp, t, ref, ref))
        elif mc:
            sp, k, rn, resto = mc.groups()
            per = ' period "today()"' if rn in cortes and " period " not in resto else ""
            mt = re.match(r'^(.*?)(\s+title\s+"[^"]*")?\s*$', resto)
            r.append('%s%s "%s.%s"%s%s%s' % (sp, k, P, rn, mt.group(1), per, mt.group(2) or ""))
        else:
            if re.match(r'^\s*(kpi|chart|table)\b', x): aviso("no reconocido: " + x.strip())
            r.append(x)
    res.append(r)

# cierre del model: la última llave del archivo
j = len(out) - 1
while j >= 0 and out[j].strip() == "": j -= 1
if out[j].strip() != "}":
    sys.exit("no encontré la llave de cierre del model")
cuerpo = out[:j]
while cuerpo and cuerpo[-1].strip() == "": cuerpo.pop()
cuerpo += ["", "\t// Informes y tableros: modelos de vista al nivel de model (dkl-ddm 1.3, ESPEC-report-dashboard.md)"]
for k, r in enumerate(res):
    if k: cuerpo.append("")
    cuerpo += r
cuerpo += out[j:]
txt = nl.join(cuerpo)
if a.escribir:
    open(a.archivo, "w", encoding="utf-8").write(txt)
    print("migrado: %s (%d vistas)" % (a.archivo, len(res)), file=sys.stderr)
else:
    sys.stdout.write(txt)
