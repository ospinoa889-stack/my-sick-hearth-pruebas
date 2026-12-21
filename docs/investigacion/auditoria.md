# Auditoría de pulido · My Sick Hearth · Pruebas (móvil 412×915)

Carpeta de evidencia: `/tmp/claude-0/s/968885005565/scratchpad/audit/` (scripts, JSON crudos, capturas).
Scripts: `lib.js` (servidor + grabador rAF/longtask), `fluidez.js` (`node fluidez.js <1|4|6> [shots] [nogl]`), `player_probe.js`, `visual.js`, `targets2.js`, `explore.js`.
Resultados crudos: `res_fluidez_x1.json`, `x4`, `x6`, `x1_nogl`, `x4_nogl`, `res_visual.json`; logs `run_x*.log`.

## 0. Lectura honesta antes de los números
- Dispositivo objetivo (dicho por el usuario): **Redmi Note 14 4G** (Helio G99, Mali-G57 MC2, AMOLED 120 Hz). El usuario dice que la app "va fluida". Mis mediciones **lo confirman** para inicio, carrusel y hoja de canciones: el carrusel va a 60 fps incluso con CPU 6× (el movimiento es `transform`, lo hace el compositor). **La sensación "blanda" NO viene de tirones en esas pantallas.** Viene de diseño/pulido (curvas, feedback, jerarquía, contenido de muestra) y de dos zonas con coste real: el arranque y el reproductor.
- Límite fuerte del entorno: Chromium headless usa **SwiftShader (WebGL por CPU)**. Todo lo medido *dentro del reproductor* con WebGL activo (partículas) está dominado por ese render por software: `(program)` = 95 % del hilo y el JS propio cuesta solo **0,62 ms/cuadro** (`player_probe.js`, `__perf()` de la propia app). Por eso reporto el reproductor **también con WebGL desactivado (`nogl`)**, que mide el coste DOM/CSS/JS sin el artefacto. Los números "con GL" del reproductor NO se extrapolan a un Mali-G57 real.
- rAF de Chromium headless corre a 60 Hz: **no se puede medir el presupuesto de 8,3 ms (120 Hz) con deltas de rAF**. Lo sustituyo por *ms de hilo principal por cuadro* (`taskMs/n`, columna "ms/cu"). Regla: >8,3 ms/cu ⇒ no se sostienen 120 Hz; >16,7 ⇒ no se sostienen 60 Hz.
- El equipo de pruebas es compartido y ruidoso: dos corridas 1× del reproductor con GL variaron mucho (21–51 fps). Los valores `nogl` y de inicio/carrusel fueron estables entre corridas.
- Three.js (partículas del inicio) está **embebido** en index.html, así que sí cargó; cdnjs/lrclib bloqueados no afectaron. Sin errores JS en ninguna corrida (`errs` vacío).

## 1. Las 10 causas principales de que se sienta "blanda" (por impacto estimado)
Impacto = mi juicio sobre cuánto contribuye a la sensación; la evidencia es medida o citada.

1. **Retroalimentación táctil casi inexistente en la app de inicio y en el gesto central del reproductor.** `navigator.vibrate` aparece solo 5 veces en index.html (`:889` cerrar hoja, `:977` latidos del corazón, `:1754-1755` mini-reproductor, `:2783`). **Nada** al cambiar de álbum en el carrusel, al tocar una canción, al marcar favorito ni al abrir la hoja. En el reproductor hay 30 `buzz()` (menús, EQ) pero **no** en tocar-para-pausar (`reproductor.html:1357`) ni en abrir el menú. Estados `:active` en el reproductor: 7 en todo el archivo; `.hover` (4) se queda "pegado" en táctil.
2. **Curvas y duraciones sin sistema.** Hay ≥ 9 curvas distintas para cosas parecidas (tabla §2): `--ease` cubic-bezier(.22,.8,.3,1) en la app, `.22,1,.36,1` en paneles del reproductor, `.2,.8,.2,1` portada, `.2,.9,.2,1` cambio de canción, overshoot `.3,1.4,.5,1` solo en el menú ⋮, y `ease` por defecto en muchos (`#veil`, `.bt`, `.bars u::after`). La hoja de canciones dura .5 s con velo de .4 s; en el reproductor el panel dura .42 s con velo de .3 s (el velo termina antes que la hoja). Resultado: nada se siente "de la misma familia".
3. **Las transiciones no heredan la velocidad del dedo.** El carrusel suelta con duración fija `.55s` (`index.html:60,818`) y cerrar la hoja arrastrando usa `.5s` fijo (`:116`) aunque el gesto haya sido un golpe rápido; no hay resorte ni inercia. Tampoco hay rebote/estiramiento visual con feedback en los extremos más allá del `.3` de resistencia (`:829`). Es la diferencia principal frente a apps "masterizadas" (spring/velocidad).
4. **Contenido de muestra y arte de baja calidad se ven "sin terminar".** Los 6 álbumes demo tienen canciones falsas ("Artista 1…4", `index.html:795-806`) y las carátulas son JPEG 1080×1920 muy comprimidos (221–322 KB c/u, 2,2 MB en base64): se ve bandas/artefactos alrededor de la mano y el casco (captura `f_01_inicio.png`, `cmp_home.png`). Todos los álbumes usan exactamente la misma plantilla; el texto grande ("Under Yankee", peso 300) sobre foto es el único elemento de jerarquía.
5. **Los teléfonos corren siempre en modo "ligero".** `index.html:769`: `LITE=1` si el puntero es táctil y `screen.width<700` (cualquier celular, también el Redmi). Eso apaga `filter:blur` de los fondos (`:70`), `backdrop-filter` de pills (`:70`) y **todo** `backdrop-filter` del reproductor (`reproductor.html:59`: `.lite *{backdrop-filter:none!important}`). Los paneles quedan casi opacos (alfa .975 sin desenfoque): se ve texto "fantasma" del título atravesando el panel Velocidad/Resumen (`v_panel_VEL.png`, `f_09_resumen.png`) y se pierde el efecto vidrio premium. Es una decisión de rendimiento razonable para la GPU Mali, pero es una causa directa de aspecto plano. (Comparativa `cmp_player.png`/`cmp_menu.png`: lite 0 vs 1.)
6. **El reproductor no muestra controles.** Solo hay un ⋮ y un texto "Toca en cualquier parte para pausar"; saltar de canción es deslizar una franja invisible (`reproductor.html:1383-1450`). Sin botones play/pausa/siguiente visibles no hay nada que "sentir" al tocar. En letras aparecen **dos** botones de cierre compitiendo: el ⌄ de la app (cierra todo el reproductor) y la ✕ de las letras (`f_10_letra.png`).
7. **Animaciones de propiedades caras y `transition: all`.** `#name` anima `letter-spacing` 3,2 s y `filter` 2,2 s (`index.html:47`; layout por cuadro; en el arranque con 4× el 1.er toque da 19,5 fps con 10 tareas largas de hasta 84 ms); `.txt h2` anima `filter: blur(8px)→none` + translate 1 s **cada vez que cambias de álbum** (`:79,82-83`); barras de progreso animan `width` (`.flp i :96`, `.oz-bar i reproductor:295`, `.rcb i :335`); `transition:.3s`/`.4s` abreviado (= `all`) en `.bt :88`, `#veil :118`, `.tr button svg :134`. En una GPU Mali-G57 un blur de texto animado es de las cosas más caras.
8. **Arranque pesado y con tirón visible.** index.html = **3,75 MB** en un solo documento (Three.js 603 KB + GSAP 72 KB **sin uso**: ninguna llamada a `gsap.` fuera de la cabecera/cargador, + fuentes 114 KB + 6 imágenes 2,2 MB + reproductor 438 KB en base64). FCP: **204 ms (1×) → 1088 ms (4×) → 1324 ms (6×)**; con 4× hay 27 tareas largas (>50 ms) hasta ~4,7 s y con 6× 34 hasta ~5,5 s; cuadro peor 267–367 ms (1×), 383 ms (4×), 450 ms (6×). Es lo primero que ve el usuario, y se ve el corazón "arrastrándose" antes de que responda.
9. **Abrir el reproductor por primera vez bloquea el hilo.** `warm()` (`index.html:1757`) decodifica 438 KB de base64 y crea un iframe `srcdoc` de 328 KB: tarea larga de **84 ms (1×), 263 ms (4×), 392 ms (6×)** y cuadros de 100/367/567 ms; la transición `#player` (.32 s, `:200`) arranca encima de ese bloqueo. Solo se precalienta al abrir la hoja de un álbum con canciones reales (`:858`); si el usuario toca play directo, el tirón cae justo en la animación.
10. **Legibilidad y objetivos táctiles en listas/paneles.** Contraste < 4,5:1 en texto pequeño: numeración de pistas `#fff5` 11 px = **2,96:1**; `.tr em` `#fff6` = 3,78; `.hint2` `#fff6` 11 px = 3,78; player `.qual` (10,5 px) 3,8; `.eqh` 11 px 4,07. Toques < 44 px (medidos con `targets2.js`): selector de orden de la hoja (Original/Título/Artista/Duración) **34 px** de alto; chips del EQ/velocidad/resumen **40 px**; sliders `<input>` **30 px** (pulgar de 22 px); botones de cola **42×42**; `#vizVel/#vizRx` **22–28 px**; el chip "2×" cae solo en una segunda fila (`v_panel_VEL.png`). Los iconos de la barra superior sí cumplen 44 px.

Notas que no alcanzan a ser causa principal: `user-scalable=no` en el viewport; el reproductor ignora `prefers-reduced-motion` salvo en letras (con `reducedMotion:'reduce'` siguen corriendo `breathe` y `pulse`, y el menú conserva `transition .3s`), mientras que la app de inicio sí lo respeta (0 animaciones en reposo, hoja 0 s).

## 2. Tabla de animaciones (archivo:línea; `I`=index.html, `R`=src/reproductor.html)
Leyenda de problemas: **L**=propiedad que fuerza layout, **P**=paint/filtro caro, **A**=`transition: all`, **E**=curva `ease` por defecto/inconsistente, **D**=duración dudosa.

| Elemento | Propiedad | Duración | Curva | Línea | Problema |
|---|---|---|---|---|---|
| canvas (corazón/partículas) | opacity | .9 s | ease | I:45 | E |
| #parts | opacity (+pin 3 s) | 1 s / 3 s | ease | I:46 | E |
| #name | opacity, **letter-spacing**, **filter** | 1.6 s, **3.2 s**, 2.2 s | ease / cubic-bezier(.2,.7,.2,1) / ease | I:47 | L,P,D (3 curvas distintas) |
| #home | opacity | 1 s | ease | I:57 | E, D (lento para entrar) |
| .rail (carrusel) | transform | .55 s | --ease (.22,.8,.3,1) | I:60,818 | D: fijo, sin velocidad del dedo |
| .art.ph Ken Burns | transform | 24 s | ease-in-out alt. | I:63-64 | ok (compositor) |
| .art i (blobs) | transform + `filter:blur(38px)` estático | 14/18/11 s | ease-in-out | I:66-71 | P (blur grande; se apaga en lite) |
| .rings | rotate | 60 s | linear | I:72-73 | ok |
| .hv corazón | scale | 1.6 s | ease-in-out | I:76-77 | ok |
| .txt small/h2/p | opacity, **filter blur 8px**, translateY | .8 / **1** / .9 s | ease (default) | I:79-83 | P, E (cada cambio de álbum) |
| .bars u::after | transform | .5 s | **ease** | I:86 | E (modo `.one`: .3 s --ease, I:142) |
| .bt | **all** | .3 s | ease | I:88 | A,E |
| .flp i / .rcb i | **width** | .4 / .25 s | ease / linear | I:96, I:335 | L |
| #sheet | transform | **.5 s** | --ease | I:116 | D (.5 vs .42 del panel del player) |
| #veil | **all** | .4 s | ease | I:118 | A,E; termina antes que la hoja |
| .tr | background | .18 s | --ease | I:129 | ok |
| .tr button svg | **all** + pop .4 s | .3 s | ease | I:134-135 | A |
| .tr .eqb u | scaleY | .95/.7/1.15 s | ease-in-out alt. | I:172-174 | ok |
| #toast | opacity, transform | ver línea | --ease | I:138 | ok |
| #mini | opacity, transform | .35 / .45 s | --ease | I:154 | D: duraciones distintas |
| #mini .mbar u | transform | 1 s | linear | I:163 | ok |
| .txt (lift) | translate | .45 s | --ease | I:179 | ok |
| .vc | bottom, opacity | .4 / .3 s | --ease | I:151 | **L** (`bottom`) |
| .pill | background, opacity | .3 s | --ease | I:184 | ok |
| #player | opacity, translateY(24px) | .32 s | --ease | I:200-201 | D: choca con tarea larga de `warm()` |
| #ask/.askb | opacity / transform | .22 / .25 s | --ease | I:261,263 | ok |
| #ytp | opacity, transform | .3 s | --ease | I:305 | ok |
| R .bg-mesh | opacity | 1.2 s | ease | R:47 | E |
| R .blob | transform | 24/30/36 s | ease-in-out | R:40-44 | blur 90 px (apagado en lite) |
| R .cover-wrap | transform | .8 s | (.2,.8,.2,1) | R:104 | curva propia |
| R .cover-glow | opacity + pulse | .8 s / 3.2 s | ease / ease-in-out | R:110-113 | ok |
| R .cover img | opacity | .6 s | ease | R:121 | E |
| R .progress / .zone .slide | opacity | 1.2 s / 1 s | ease | R:140,161 | D |
| R .bar-track / .bar-knob | height / transform | .2 s | ease | R:146,149 | L (`height`) |
| R .menu | transform, opacity | .3 s / .2 s | **(.3,1.4,.5,1) overshoot** | R:174 | única con rebote; resto sin |
| R .mi | background | .18 s | (.22,1,.36,1) | R:176 | ok |
| R .pv (velo) / .ps (hoja) | opacity / transform | **.3 s / .42 s** | (.22,1,.36,1) | R:224,230 | D: desfasados |
| R .eqp, .abbtn, .tgl | background, color | .2 s | ease | R:259,266,274 | E |
| R .tgl i::after | transform | .22 s | (.22,1,.36,1) | R:275 | ok |
| R .oz-bar i | **width** | .4 s | (.22,1,.36,1) | R:295 | L |
| R swipe de canción (`stageTo`) | translate, rotate, opacity | out .2 s / in .34 s | (.5,0,1,.6) / (.2,.9,.2,1) | R:1390-1397 | curvas propias; opacity en glow se pisa con `animation:none` |
| R .gota | transform, opacity | .9 s | (.2,.7,.2,1) | R:190-191 | ok |
| R .toast | opacity, transform | .3 s | ease | R:208 | E |
| R .lyr (pantalla) | opacity, transform | .35 s | --lc (.22,1,.36,1) | R:378-379 | ok |
| R .lyr-list p | opacity | .6 s | (.4,0,.2,1) | R:408 | curva propia |
| R letra palabra | opacity, text-shadow | .18 s | linear | R:416 | P (`text-shadow` animado) |
| R .qr.sh | transform | .16 s | ease | R:254 | E |
| R .zone .arr / hint | color, opacity | .3–.8 s | ease | R:156-166 | E |

Saltos sin animación / apariciones de golpe: el contenido de la hoja se reemplaza con `innerHTML` al abrir (`I:845-870`, sin entrada escalonada de filas); el menú de pista `#trm` aparece con `hidden=false` sin transición (`I:1781-1784`); `mini.querySelector('.mp').innerHTML` intercambia el icono play/pausa sin morph (`I:1748`); los paneles del reproductor reemplazan su cuerpo con `innerHTML` al cambiar periodo.

## 3. Fluidez medida (rAF a 60 Hz + `Performance.getMetrics`; fotogramas >16,7 ms ≈ columna ">17,5" para absorber jitter; >33,4; peor cuadro; "ms/cu" = ms de hilo principal por cuadro)
Nota 120 Hz: criterio >8,3 ms/cu. Las columnas de GL no extrapolan a GPU real (ver §0). `nogl` = sin WebGL.

### 3.1 Arranque (carga de `/index.html`, 3 s después)
| Config | DCL/load | First Paint | FCP | tareas largas (n / fin) | fps medio | cuadros >33 ms | peor cuadro | heap JS |
|---|---|---|---|---|---|---|---|---|
| 1× | 460–590 ms | 92–104 | 204–224 ms | 1–2 / ~450 ms | 49–52 | 3–5 | 267–367 ms | 11,5 MB |
| 4× | 1654 ms | 392 | 1088 ms | **27 / 4,7 s** | **16** | 65 de 78 | 383 ms | 13,9 MB |
| 6× | 2027 ms | 416 | 1324 ms | **34 / 5,5 s** | **16** | 50 de 84 | 450 ms | — |
LCP no disponible (el corazón es canvas). Recurso: 3 750 031 B transferidos (sin compresión en el servidor de pruebas; con gzip/brotli real bajaría el transporte, **no** el coste de parseo). Nodos DOM al final: ~1 500; listeners 317.

### 3.2 Por interacción (1× / 4× / 6×; "nogl" = 1× y 4× sin WebGL). Formato: fps medio · cuadros>17,5/>33,4 · peor cuadro · ms/cu
| Interacción | 1× | 4× | 6× | 1× nogl | 4× nogl |
|---|---|---|---|---|---|
| Intro: 1.er toque (latido) | 57 · 5/0 · 33 · 15,7 | 19,5 · 42/35 · 100 · 48,8 | 22,9 · 47/32 · 67 · 43,3 | 60 · 0/0 · 17 · 3,1 | 60 · 0/0 · 17 · 12,4 |
| Intro: 2.º toque (ECG + abre inicio) | 57 · 17/1 · 50 · 9,4 | 39,5 · 63/50 · 67 · 15,6 | 38 · 61/49 · 67 · 18,3 | 60 · 0/0 · 17 · 3,0 | 55,7 · 22/2 · 67 · 10,8 |
| Inicio en reposo (3 s) | 60 · 0 · 17 · 0,9 | 60 · 0 · 17 · 3,9 | 59,7 · 1/1 · 33 · 8,4 | 60 · 0 · 17 · 0,9 | 60 · 0 · 17 · 4,0 |
| Carrusel (3 swipes + 1 atrás, peor de los 4) | 60 · 0/0 · 17 · 2,0 | 60 · 0/0 · 17 · 5,5 | 57,5–59,5 · ≤5/2 · 33 · 11,4 | 60 · 0 · 17 · 1,8 | 60 · 0 · 17 · 7,0 |
| Hoja: abrir ("Ver canciones") | 51 · 10/5 · 50 · 1,2 | 53,7 · 8/0 · 33 · 5,7 | 52 · 8/2 · 67 · 6,7 | 52 · 10/4 · 33 · 1,4 | 51 · 10/3 · 50 · 6,1 |
| Hoja: scroll de la lista | 54 · 18/5 · 50 · 1,3 | 47,5 · 35/11 · 67 · 6,0 | 48 · 35/10 · 67 · 8,7 | 51,5 · 26/7 · 50 · 1,4 | 47,6 · 37/9 · 50 · 5,0 |
| Hoja: cerrar arrastrando | 59 · 2/0 · 33 · 1,8 | 59,5 · 1/0 · 33 · 5,6 | 57,5 · 5/1 · 33 · 7,2 | 57,5 · 4/1 · 50 · 1,9 | 56,6 · 4/3 · 67 · 6,8 |
| Reproductor: crear iframe + cargar | 56 · 2/1 · 100 · 4,0 (tarea larga 84 ms) | 44 · 4/3 · **367** · 14,2 (263 ms) | 35 · 9/8 · **567** · 23,6 (392 ms) | 57 · 2/2 · 83 · 3,8 | 46 · 4/3 · 283 · 12,7 (208 ms) |
| Reproductor: abrir + enviar canción | (GL) 0,3 fps, un cuadro de 4 s por SwiftShader — **artefacto** | 2 fps, 2,6 s — artefacto | 13 · 38/28 · 583 · 75 | 58,7 · 3/2 · 50 · 4,7 | 51,7 · 10/7 · 150 · 16,8 |
| Reproductor: reposo sonando | 21–51 (GL, artefacto) · ms/cu 4–47 | 16,7 (GL) | 25,5 (GL) | 60 · 0 · 17 · 3,9 | 58 · 5/3 · 67 · 14,0 |
| Menú ⋮ abrir | 28 (GL) · 33,6 | 22,6 (GL) | 12,5 (GL) | 60 · 0 · 17 · 4,9 | 49,6 · 12/5 · 67 · 16,8 |
| Panel Ecualizador abrir | 49 (GL) | 17,4 (GL) | 10,7 (GL) | 60 · 0 · 17 · 4,8 | 54 · 7/5 · 83 · 14,2 |
| Panel Velocidad y tono abrir | 41 (GL) | 25 (GL) | 15,8 (GL) | 60 · 0 · 17 · 4,3 | 57,6 · 4/1 · 33 · 13,7 |
| Panel Tu resumen abrir | 41 (GL) | 16,4 (GL) | 17,3 (GL) | 60 · 0 · 17 · 3,8 | 55 · 7/3 · 50 · 17,4 |
| Letra: abrir | 54 · 7/4 · 83 · 9,8 | 26,8 (GL) · 233 ms | 25,9 (GL) · 217 | 58 · 3/2 · 50 · 3,7 | 48 · 17/9 · 83 · 16,1 |
| Letra: scroll | 60 · 0 · 17 · 6,1 | 52,6 · 14/3 · 33 · 17,4 | 28 (GL) | 60 · 0 · 17 · 3,2 | 60 · 0 · 17 · 12,0 |
| Cambiar canción (franja inferior) | 31,7 (GL) · 30,9 | 31 (GL) | 19 (GL) | 60 · 0 · 17 · 4,4 | 55,5 · 8/4 · 67 · 14,6 |
| Cerrar reproductor | 50 · 11/6 · 67 · 7,8 | 45,7 | 33,5 | 60 · 0 · 17 · 3,6 | 51 · 9/4 · 67 · 16,4 |

Lectura:
- **Inicio/carrusel/hoja**: 60 fps estables, costo ≤ 5,5 ms/cu a 4× y ≤ 11 ms/cu a 6× → cabe en 16,7 ms (60 Hz) y *roza* los 8,3 ms de 120 Hz solo a 6×. Coincide con "va fluida". Pequeñas caídas a 50 ms al abrir/hacer scroll de la hoja en todas las configs (incl. 1×): 5–11 cuadros >33 ms por interacción (probable `backdrop-filter`/layout de `renderSheet()` + `innerHTML`; no aislado).
- **Arranque y primer toque** son lo único que no cumple a 4×/6×: tareas largas continuas durante ~5 s y 16–20 fps en la intro (mantiene el corazón + Three.js + partículas).
- **Reproductor sin GL a 4×**: 12–18 ms/cu en paneles, letra, cambio de canción → **no sostendría 120 Hz ni siempre 60 Hz** (cuadros de 50–83 ms al abrir EQ/letra/cambiar canción), y la parte de GPU real (Mali) se suma a esto. Es el punto de riesgo real.
- Memoria: heap JS 11–17 MB (`performance.memory`), ~1 450–1 950 nodos DOM, 2 documentos; sin fugas visibles en la sesión corta.

## 4. Problemas visuales (capturas en `audit/`)
1. `f_01_inicio.png` / `cmp_home.png`: carátula con compresión visible (bandas y bloques en mano/casco); los demás álbumes usan el mismo layout; barras de progreso arriba 8 segmentos de 2,5 px muy finas. Texto "Ver canciones" 12,5 px a 60 % de opacidad, bajo contraste sobre la foto.
2. `f_03_hoja.png`: pistas de muestra "Artista 1…" y numeración con contraste 2,96:1; selector Original/Título/Artista/Duración a 34 px de alto; los iconos superiores quedan visibles encima del velo (z-index 5–6 < velo 9 pero atenuados).
3. `f_05_reproductor.png`: gran vacío arriba y abajo, portada pequeña (46 vw), sin controles visibles; la franja rectangular de partículas (captura de ~2 s) en lite se ve como una banda plana de bordes duros, mientras que en la segunda canción (`f_11_cancion2.png`) y sin lite (`cmp_player.png`, izquierda) se ve el anillo circular. No pude determinar si la banda es la fase de arranque sin análisis de audio de headless o el nivel ligero; **verificar en el teléfono**.
4. `f_06_menu.png`: menú ⋮ con 13 filas + 2 sliders: es largo (se corta con máscara en pantallas bajas), mezcla íconos de peso distinto y el rebote `(.3,1.4,.5,1)` no existe en nada más.
5. `f_07_eq.png`, `v_panel_VEL.png`, `f_09_resumen.png`: texto fantasma del título atravesando el panel (alfa .975 sin blur en lite); chip "2×" huérfano en segunda fila; "menos de 1 min" a ~34 px con subtítulo de 12 px (salto de escala fuerte).
6. `f_10_letra.png` / `v_lyr_close_overlap.png`: ⌄ (cierra el reproductor) y ✕ (cierra letra) a la vez; la letra inactiva a .34 de opacidad (contraste ≈ 2,5:1 sobre gris).
7. `v_panel_COLA.png`: la cola muestra "p1/p2" (artefacto de mis archivos sin etiquetas; no es fallo de la app), pero no hay portada ni duración en las filas.
8. `v_search.png`: estado vacío de la búsqueda es solo texto ("Primero conecta la carpeta…"), sin ilustración ni botón de acción; no hay estado de carga/esqueleto en ninguna lista.
Fuentes: Mulish (300/400/500 cargadas; 600/700 y Anton se cargan bajo demanda) están embebidas en la app y en el iframe (`document.fonts.check('16px Mulish')` = true en ambos): no hay parpadeo de fuente de respaldo.

## 5. Interacción
- Gestos: carrusel por ejes (umbral 10 px, `index.html:827-836`), arriba abre hoja, hoja se cierra arrastrando solo desde el asa/cabecera (`:880-891`, bueno), cambio de canción por franja inferior (`R:1418-1450`). Sin inercia ni resorte (causa 3).
- Háptica: ver causa 1. Estados `:active` presentes en pills, `.tr`, `.mi`, `.flm`; faltan en el corazón inicial, el carrusel y botones `.bt` (solo `.bt:hover`, I:89).
- Scroll: `#tl` y `.ps-b` usan `overscroll-behavior: contain` (correcto); `html` no declara `overscroll-behavior` pero `touch-action:none` + `overflow:hidden` evitan el rebote; no hay rebote elástico propio.
- Accesibilidad: `aria-label` presentes en los botones principales (mini, atrás, más opciones); sin `prefers-reduced-motion` en el reproductor salvo letras; `user-scalable=no`; foco visible definido (`:focus-visible`, I:222 y R:153).

## 6. Lo que no pude medir
- Rendimiento en un Redmi Note 14 4G real (Mali-G57): CPU throttling ≠ GPU; `backdrop-filter`, `filter:blur`, capas grandes semitransparentes y WebGL a resolución nativa deben tratarse como **alto riesgo** sin medirlo en el aparato. Candidatos, por coste estimado: partículas WebGL (reproductor y fondo del inicio), `#sheet`/`.ps`/`.menu` con backdrop-filter, `.txt h2` con blur animado, blobs con `blur(38–90px)` (solo fuera de lite).
- Fotogramas a 120 Hz reales (rAF headless va a 60 Hz); el presupuesto de 8,3 ms solo se aproxima con ms/cu.
- WebGL real: SwiftShader invalida las cifras del reproductor con GL; no hay GPU aquí.
- Biblioteca real (miles de pistas), Google Drive, carpetas, letras de lrclib/Deezer (red bloqueada), voz, notificaciones/pantalla de bloqueo, hápticos reales, deslizamientos reales con 240 Hz de muestreo táctil.
- Memoria a largo plazo, batería y temperatura; `performance.memory` es aproximada.
- Aislar qué parte exacta del frame de 50 ms al abrir la hoja se debe a `renderSheet()`/layout vs. backdrop-filter (no tracé con DevTools Timeline completo).
