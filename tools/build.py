#!/usr/bin/env python3
"""Arma index.html a partir de src/reproductor.html.

El reproductor va dentro de index.html como base64 (window.__REP_B64). Editar a mano
ese bloque es imposible, así que se edita src/reproductor.html y se corre:

    python3 tools/build.py

El script:
  1. codifica src/reproductor.html (UTF-8) en base64 y lo pone en index.html;
  2. comprueba que al decodificarlo sale exactamente el mismo texto;
  3. cambia el nombre de la caché del service worker (sw.js) para que la app
     instalada baje la versión nueva.
"""
import base64, hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
idx_p, rep_p, sw_p = ROOT / 'index.html', ROOT / 'src' / 'reproductor.html', ROOT / 'sw.js'

rep = rep_p.read_bytes()
rep.decode('utf-8')  # falla si el archivo no es UTF-8 válido
b64 = base64.b64encode(rep).decode('ascii')

idx = idx_p.read_bytes().decode('utf-8')
pat = re.compile(r"window\.__REP_B64='[A-Za-z0-9+/=]*'")
if len(pat.findall(idx)) != 1:
    sys.exit('ERROR: no encontré exactamente un window.__REP_B64 en index.html')
idx = pat.sub(lambda m: "window.__REP_B64='" + b64 + "'", idx)

back = base64.b64decode(pat.search(idx).group(0)[len("window.__REP_B64='"):-1])
if back != rep:
    sys.exit('ERROR: el base64 no devuelve el reproductor original')
idx_p.write_bytes(idx.encode('utf-8'))

h = hashlib.sha256(idx.encode('utf-8')).hexdigest()[:10]
sw = sw_p.read_text(encoding='utf-8')
sw2, n = re.subn(r"const CACHE = 'msh-pruebas-[0-9a-f]+';", f"const CACHE = 'msh-pruebas-{h}';", sw)
if n != 1:
    sys.exit('ERROR: no encontré la línea const CACHE en sw.js')
sw_p.write_text(sw2, encoding='utf-8')
print(f'OK: reproductor {len(rep):,} bytes -> index.html {len(idx):,} bytes · caché msh-pruebas-{h}')
