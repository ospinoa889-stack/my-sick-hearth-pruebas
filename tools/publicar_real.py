#!/usr/bin/env python3
"""Pasa la versión de pruebas a la app real (repo my-sick-hearth).
Uso: python3 tools/build.py && python3 tools/publicar_real.py ../my-sick-hearth
Copia index.html y sw.js con el nombre y la caché de la app real. Su manifest y sus íconos no se tocan. No hace commit ni push."""
import hashlib, pathlib, re, sys
aqui = pathlib.Path(__file__).resolve().parent.parent
real = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else sys.exit(__doc__)
if '"name": "My Sick Hearth"' not in (real / 'manifest.webmanifest').read_text(encoding='utf-8'):
    sys.exit('ERROR: esa carpeta no es la app real')

def cambia(s, a, b):
    if s.count(a) != 1: sys.exit(f'ERROR: esperaba una vez: {a}')
    return s.replace(a, b)

idx = (aqui / 'index.html').read_bytes().decode('utf-8')
idx = cambia(idx, '<meta name="apple-mobile-web-app-title" content="MSH Pruebas">', '<meta name="apple-mobile-web-app-title" content="Hearth">')
idx = cambia(idx, '<title>MSH Pruebas</title>', '<title>My Sick Hearth</title>')
idx = cambia(idx, ' <small style="font-size:.5em;color:#ffc400;letter-spacing:.1em">PRUEBAS</small>', '')
h = hashlib.sha256(idx.encode('utf-8')).hexdigest()[:10]
sw, n = re.subn(r"msh-pruebas-[0-9a-f]{10}", f'msh-app-{h}', (aqui / 'sw.js').read_text(encoding='utf-8'))
if n != 1: sys.exit('ERROR: no encontré la caché en sw.js')
sw = cambia(sw, "startsWith('msh-pruebas-')", "startsWith('msh-app-')")
if 'msh-pruebas' in idx + sw or 'MSH Pruebas' in idx: sys.exit('ERROR: quedaron restos de Pruebas')
(real / 'index.html').write_bytes(idx.encode('utf-8'))
(real / 'sw.js').write_bytes(sw.encode('utf-8'))
print(f'OK: app real lista en {real} · caché msh-app-{h}')
