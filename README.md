# My Sick Hearth · Pruebas

Copia de pruebas de [My Sick Hearth](https://github.com/ospinoa889-stack/my-sick-hearth).
Aquí se prueban las mejoras antes de pasarlas a la app que usas todos los días.

## Instalarla junto a la app real

1. Activa GitHub Pages en este repo: **Settings → Pages → Branch: `main` / `(root)` → Save**.
2. Abre el enlace que te da GitHub Pages en Chrome del celular y toca **Instalar app**.
   Se instala como **MSH Pruebas**, con una franja amarilla en el ícono.

Las dos apps comparten tu biblioteca, favoritos e historial (están en el mismo dominio).
Los ajustes nuevos de la app de pruebas se guardan aparte (claves `musica.v2.*`), así que
no cambian nada de la app real. La caché de cada app también es independiente.

## Cómo está hecho

- `index.html`: la app completa (inicio, biblioteca, Drive, voz…). El reproductor va
  metido adentro en base64 (`window.__REP_B64`), así que **no se edita a mano**.
- `src/reproductor.html`: el reproductor, legible. Se edita aquí y luego:

  ```bash
  python3 tools/build.py   # mete el reproductor en index.html y cambia la versión del service worker
  node tests/smoke.js      # abre la app en Chromium y falla si hay errores de JavaScript
  ```

- `src/letras.js`, `src/comun.js`, `src/animar.js`, `src/inicio.js`, `src/inicio.css`: partes sueltas que `build.py` copia
  entre sus marcas (`START`/`END`). `letras` y `comun` van en el inicio y en el reproductor; las otras, solo en el inicio.
- `GUIA-GOOGLE-DRIVE.md` y `GUIA-YOUTUBE.md`: cómo conectar cada servicio.
- `tests/`: pruebas automáticas (Playwright) y audios de prueba.
- `.claude/`: los subagentes de fable-mode para Claude Code (no afectan a la app).

## Pasar a la app real

Desde el 2 ene 2027 la app real sale de aquí: `python3 tools/build.py && python3 tools/publicar_real.py ../my-sick-hearth`.
Las dos apps comparten ajustes y música guardada (mismo dominio, mismas claves).
