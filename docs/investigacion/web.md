# Investigación web: reproductores de la comunidad + técnicas para una PWA de música fluida en Chrome Android

Fecha: 2026-12-21. **[V]** = leído o ejecutado en esta sesión. **[I]** = inferencia mía. **[C]** = dato que me pasó el coordinador y que yo no verifiqué.

**Contexto añadido a media tarea [C]:** el móvil del usuario es un Redmi Note 14 (según el coordinador, la ficha de Xiaomi dice Helio G99-Ultra con Mali-G57 MC2 en 4G, Dimensity 7025-Ultra en 5G, AMOLED a 120 Hz). El usuario eligió animaciones «cinematográficas» y siente blandos «Inicio y carrusel» y «Listas y biblioteca». Yo no pude leer mi.com. Por eso el apartado «Presupuesto de 8,3 ms» es la parte más orientada a ese equipo.

**Límite de herramientas:** `developer.mozilla.org`, `web.dev`, `developer.chrome.com`, `caniuse.com`, `w3.org`, `gitlab.gnome.org` y `wikipedia` devolvieron 403 del proxy. No pude leer esas páginas.
- El soporte en Chrome Android sale de **mdn/browser-compat-data (BCD)**, la base que alimenta las tablas de compatibilidad de MDN. La leí en `https://raw.githubusercontent.com/mdn/browser-compat-data/main/<ruta>.json`. Allí `chrome_android: "mirror"` significa «igual que Chrome de escritorio»; usé la versión de `chrome`.
- Los repos se clonaron (superficial) en `/tmp/claude-0/s/968885005565/scratchpad/inv-web/` y leí los archivos citados.
- Las pruebas se hicieron en Chromium 158 de escritorio headless (Playwright). **No hay prueba en Chrome Android ni en un Redmi.**

---

## Parte A. Reproductores de la comunidad

Licencias (leí cada `LICENSE`/`package.json`): Feishin GPL-3.0, Navidrome GPL-3, airsonic-refix AGPL-3, Spotube AGPL-3, AMLL AGPL-3, Better Lyrics GPL-3. **No se puede copiar su código a una app propietaria.** Todo lo de abajo es idea descrita con mis palabras + enlace. Koel: no hay `LICENSE` en la raíz del clon, no verifiqué su licencia. Los snippets de la Parte B son míos.

- **Feishin** — cliente de escritorio/web/Docker para Navidrome, Jellyfin y Subsonic; sucesor de Sonixd; React + Mantine + `motion`. <https://github.com/jeffvli/feishin> **[V]**
- **Sonixd** — predecesor de Feishin (el README de Feishin dice «Rewrite of Sonixd»). <https://github.com/jeffvli/sonixd> **[V]** solo la mención.
- **Navidrome (UI web)** — interfaz React/react-admin con atajos, ReplayGain y Media Session. <https://github.com/navidrome/navidrome> (`ui/src`) **[V]**
- **Amberol (GNOME)** — **no verificado**: gitlab.gnome.org bloqueado y el mirror de GitHub que probé no existe. No afirmo nada de él.
- **Spotube** — hoy Kotlin Compose Multiplatform; solo referencia de UI. <https://github.com/krtirtho/spotube> **[V]**
- **Apple Music-like Lyrics (AMLL)** — librería web (DOM/React/Vue) de letras estilo Apple Music y fondo fluido WebGL. <https://github.com/Steve-xmh/applemusic-like-lyrics> **[V]** (README pide co-mantenedores).
- **Koel** — servidor + web Vue; «el más pulido» es opinión de reseñas web (no verificada). <https://github.com/koel/koel> **[V]** código.
- **airsonic-refix** — PWA Vue para Subsonic. <https://github.com/danejur/airsonic-refix> **[V]** `src/player/store.ts`.
- **Better Lyrics** — extensión de letras para YouTube Music. <https://github.com/boidushya/better-lyrics> **[V]** solo README y estructura.
- Xonic UI y Aoede aparecieron en la búsqueda; no los leí.

### Tabla de ideas (rutas relativas a la raíz de cada repo)

| # | Idea | App y cómo lo hace | Fuente | Esfuerzo |
|---|---|---|---|---|
| 1 | Fondo de pantalla completa = portada difuminada + color dominante | Feishin saca un color «dominant» con `fast-average-color` y lo anima con `motion` 2 s; imagen de fondo con `backdrop-filter: blur(var(--image-blur))` más una capa de opacidad. Todo configurable. | `feishin/src/renderer/features/player/components/full-screen-player.tsx` (~l.283), `full-screen-player.module.css` l.81 | bajo |
| 2 | Ajustes de apariencia del reproductor (fondo dinámico, blur, opacidad, imagen vs color) | Feishin guarda `dynamicBackground`, `dynamicImageBlur`, `dynamicIsImage`, `opacity` y tiene modal de ajustes. Encaja con la petición «hazme preguntas / personalizable». | `full-screen-player.tsx`, `full-screen-player-settings-form.tsx` | bajo |
| 3 | Fundido al cambiar de portada | `AnimatePresence`: sale 0.8 s lineal, entra 0.4 s. | `full-screen-player-image.tsx` l.30-50 | bajo |
| 4 | Rebote barato al cambiar tamaño | `transition: width .6s cubic-bezier(0.34,1.38,0.64,1)`: el 1.38 sobrepasa un poco. | `full-screen-player.module.css` l.52-57 | bajo |
| 5 | Línea activa nítida, resto atenuado vía variable | `.synchronized-lyrics:has(.lyrics-line-active) .lyric-line:not(.lyrics-line-active){opacity:var(--lyric-opacity,.3)}`. | `feishin/.../lyrics/styles/synchronized-lyrics-animation.css` | bajo |
| 6 | Karaoke palabra a palabra | Texto gemelo transparente con `background-clip:text` y degradado cuyo avance son dos `@property` numéricas animadas con `transition` (duración de la palabra ×1.6); al pausar se congela con duración gigante. | `.../lyrics/styles/karaoke-animation.css` | medio |
| 7 | Scroll de letras proporcional a la distancia | rAF propio, `easeOutCubic`, 0.55 ms/px entre 350 y 850 ms, cancelable; ≤2 px salta directo. | `.../lyrics/api/lyrics-scroll.ts` | bajo |
| 8 | Adelantos de sincronía en letras | Constantes: línea 800 ms, sync 115 ms, richsync 150 ms. | `.../lyrics/hooks/lyrics-animation-engine.ts` l.14-23 | bajo |
| 9 | Letras con resortes físicos por línea | AMLL: clase `Spring` (solver analítico, créditos MIT en el archivo) con mass/damping/stiffness; cada línea tiene resorte de posición Y y escala (ej. 1/10/100; 0.9/15/90; 2/25/100). `arrived()` dice cuándo parar. | `applemusic-like-lyrics/packages/core/src/utils/spring.ts`, `lyric-player/base/index.ts` l.182-200 | medio |
| 10 | Cascada («stagger») y profundidad en letras | AMLL retrasa cada línea; el retraso se divide entre 1.05 por línea; calcula blur, opacidad y «ventana de brillo» según distancia a la activa. | `lyric-player/base/index.ts` l.965-1000 | medio |
| 11 | Fondo fluido «mesh gradient» WebGL | AMLL: `bg-render/mesh-renderer` con shaders; cita https://movingparts.io/gradient-meshes. README exige Chromium ≥120 para todos los efectos. La app ya tiene Three.js. | `packages/core/src/bg-render/mesh-renderer/index.ts` | alto |
| 12 | Paleta con K-means/octree en Lab | AMLL compara ambos algoritmos por dispersión en Lab. | `packages/core/src/bg-render/palette/auto.ts` | medio |
| 13 | Preprocesar portada para fondo (blur, saturar, oscurecer) | AMLL: `blurImage`, `saturateImage`, `brightnessImage` sobre `ImageData`. | `packages/core/src/bg-render/img.ts` | bajo |
| 14 | Crossfade con dos reproductores y 4 curvas | Feishin: al faltar `crossfadeDuration` arranca el siguiente a volumen 0 y por tick ajusta volúmenes (equal-power, exponencial, lineal, S). | `feishin/.../audio-player/web-player.tsx` l.626-850 | medio |
| 15 | Crossfade con rampa en el grafo | Koel: segundo `<audio>` → `createMediaElementSource` → `GainNode` con `setValueAtTime(0)` + `linearRampToValueAtTime`; reutiliza el source por elemento. | `koel/resources/assets/js/services/crossfadeService.ts`, `audioService.ts` l.103-137 | medio |
| 16 | Gapless adelantando el arranque | Feishin: precalienta con 2 s; arranca el siguiente a `duration - padding`, con padding distinto para FLAC. | `web-player.tsx` l.754-820 | medio |
| 17 | ReplayGain con preamp y anti-clipping | `10^((gain+preamp)/20)`; con «clip» `min(g, 1/peak)`; álbum/pista y fallback en dB. | `web-player.tsx` l.443-495; `navidrome/ui/src/audioplayer/Player.jsx` | bajo |
| 18 | Atajos con diálogo de ayuda | Navidrome: Espacio, ←/→, `=`/`-`, `m`, `l`, `Shift+C`, `Shift+?`. | `navidrome/ui/src/hotkeys.js` | bajo |
| 19 | Media Session | Feishin (decenas de usos), Navidrome (`showMediaSession`), Koel (`playbackState`), airsonic-refix (`setActionHandler`). | `koel/.../QueuePlaybackService.ts` l.216-346; `airsonic-refix/src/player/store.ts` | bajo |
| 20 | Listas virtualizadas + scrollbar con estilo | Feishin: `react-window`, `react-virtualized-auto-sizer`, `overlayscrollbars`. | `feishin/package.json` l.134-148 | medio |
| 21 | Paleta de comandos / búsqueda global | Feishin `features/search`. | `feishin/src/renderer/features/search/components/home-commands.tsx` | medio |
| 22 | Visualizadores (barras + Milkdrop) | Feishin: `audiomotion-analyzer` + `butterchurn`; Koel: gestor de presets Milkdrop. | `feishin/package.json` l.101-104; `koel/.../visualizer/ManageMilkdropPresetsModal.vue` | medio (ya hay Three.js) |
| 23 | Reproductor móvil separado del de escritorio | Feishin: componentes `mobile-fullscreen-player-*`. | `feishin/src/renderer/features/player/components/` | medio |
| 24 | Velocidad de reproducción y crossfade como ajustes | Koel: `FooterPlaybackSpeedButton.vue`, `CrossfadePreferenceRow.vue`. | `koel/resources/assets/js/components/` | bajo |
| 25 | Cristal translúcido sobre portada borrosa, radio configurable | Spotube: `hazeBlur` con tinte translúcido y `blurRadius` como ajuste. | `spotube/composeApp/.../shell/AppLargePlayer.kt` l.63-65, 234-249 | bajo (ver pre-render abajo) |
| 26 | Temas con esquema JSON | Spotube: carpeta `themes/` con `schema`. | `spotube/themes/` | medio |
| 27 | Letras con varias fuentes, traducción, furigana y RTL | Feishin: `lrclib`, `netease`, `genius`, `simpmusic`. LRCLIB ya es de las fuentes. | `feishin/src/main/features/core/lyrics/*.ts` | bajo |
| 28 | Temas CSS de comunidad para letras | Better Lyrics tiene `STYLING.md` y `theme-compiler`. **[V]** solo que existen. | `better-lyrics/` | no evaluado |

---

## Presupuesto de 8,3 ms por fotograma en un Redmi Note 14 (efectos «cinematográficos»)

120 Hz = 8,33 ms por frame para JS + estilo + layout + pintado + raster + composición, y la GPU modesta [C] suele ser el cuello antes que el JS. **No medí nada en el equipo**, así que lo que sigue es criterio de diseño [I] más lo que sí probé en desktop.

| Efecto cinematográfico | Forma cara (evitar) | Forma barata | Evidencia |
|---|---|---|---|
| Fondo desenfocado de la portada | `backdrop-filter: blur()` en vivo sobre capas grandes que se mueven | Dibujar la portada **una vez por canción** en un canvas pequeño con `ctx.filter = 'blur(6px) saturate(1.4) brightness(.7)'` (BCD: `CanvasRenderingContext2D.filter` Chrome 52+) y mostrarlo escalado como `<canvas>` o `background-image` con `transform`/`opacity` | **Probado:** pre-blur en canvas 64×64 desde 300×300 = **0,7 ms, una sola vez** (Chromium 158, escritorio). Ver nota abajo. |
| Profundidad / parallax | Mover `top/left`, o recalcular layout en `scroll` | `transform: translate3d()` con 2–3 capas; en scroll usar `animation-timeline: scroll()/view()` (Chrome 115+) para que corra fuera del hilo principal | BCD `css/properties/animation-timeline.json`, `animation-range.json` (115). **Probado:** `CSS.supports` true. |
| Carrusel de inicio | Listener `scroll` que cambia escala/opacidad con JS | `scroll-snap-type` (69+) + `animation-timeline: view(inline)` para escala/opacidad por tarjeta; solo `transform` y `opacity` | BCD `scroll-snap-type.json`. **Probado:** `scroll-snap-stop: always` y `animation-range` = true. |
| Listas / biblioteca | Cientos de nodos pintados, sombras y blur por fila | `content-visibility:auto` + `contain-intrinsic-size`; sin `box-shadow` ni `filter` por fila; entrada escalonada solo con `opacity/transform` y solo para las filas visibles | **Probado:** `CSS.supports` true; BCD 85+. |
| Transición de portada | Animar `width/height` | View Transitions (111+); los pseudoelementos animan transform | **Probado** (ver Parte B). |
| Resortes/rebote | `setInterval` o JS por frame en muchos elementos | `linear()` horneado (113+) para entradas; JS por frame solo para el elemento arrastrado | **Probado:** 63 puntos, sobrepaso 1.123. |
| Partículas (Three.js ya existente) | Render permanente a resolución nativa | Resolución interna reducida (`renderer.setPixelRatio(1)` o 0.75), pausar al tapar el visualizador, pocas miles de partículas en un solo `Points` | **[I]**; no medí el visualizador. |
| Capas | `will-change` en todo | `will-change: transform` solo en lo que se anima y quitarlo al terminar | BCD 36+. |

**Degradación:** (1) interruptor en ajustes «Efectos: Cinematográfico / Equilibrado / Ligero»; (2) `prefers-reduced-motion` fuerza «Ligero»; (3) medir frames reales con `requestAnimationFrame` durante ~1 s y bajar de nivel automáticamente si la media supera ~10 ms [I]. Nota: si el teléfono tiene ahorro de batería, Chrome puede limitar la frecuencia [no verificado].

**Nota sobre el blur pre-renderizado:** un fondo borroso desde un canvas de 64×64 escalado a pantalla ya es suave por interpolación, y es difícil que se note la diferencia con un blur de 40 px en vivo. Eso [I] sale de mi criterio visual, no de una medición de calidad.

---

## Parte B. Técnicas para que se sienta nativa en Chrome Android

Soporte = BCD en la fecha de hoy. No sé qué versión de Chrome tiene el usuario; si fuera <113 fallarían varias filas.

| Técnica | Qué resuelve | Soporte Chrome Android (fuente BCD) | Riesgo / costo |
|---|---|---|---|
| **View Transitions (mismo documento)** | Transición compartida de portada (mini-reproductor ↔ pantalla completa) | `startViewTransition` **111+**; `view-transition-name` 111+; `types` 125+ (`api/Document.json`, `api/ViewTransition.json`, `css/properties/view-transition-name.json`). **Probado:** `ready` y `finished` resuelven (~292 ms); se crean `::view-transition-group(cover)`, `-new(root)`, `-old(root)`. | Hace falta respaldo si no existe. Bloquea eventos mientras dura. Nombre único por página. En iframe srcdoc no probado. |
| **WAAPI + FLIP** | Animar `transform/opacity` en el compositor, interrumpible | `Element.animate` 36+; `getAnimations` 84+; `commitStyles` 84+ (`api/Element.json`, `api/Animation.json`). **Probado:** animación con `linear()` terminó. | Bajo. Leer posiciones antes y escribir después. |
| **Resorte horneado en `linear()`** | Rebote natural sin JS por frame | `linear()` **113+** (`css/types/easing-function.json`). **Probado:** `CSS.supports` true; tabla de 63 puntos (k=180, c=14), sobrepaso máx. 1.123. | Duración fija; no reacciona a la velocidad del dedo. |
| **Resorte en JS por frame** | Inercia de gestos con velocidad real | Solo `requestAnimationFrame`. | Coste de hilo principal; mover solo `transform` y parar al llegar. |
| **Scroll-driven animations** | Parallax, cabecera que se encoge, carrusel sin listeners | `animation-timeline` **115+**; `ScrollTimeline`/`ViewTimeline` 115+ (`css/properties/animation-timeline.json`, `api/ScrollTimeline.json`). **Probado:** soportado. | Solo ≥115; respaldo con `@supports`. |
| **`content-visibility:auto`** | No pintar filas fuera de pantalla | **85+** (`css/properties/content-visibility.json`). **Probado:** soportado. | El scroll puede saltar si el tamaño estimado difiere; usar `contain-intrinsic-size: auto 64px`. |
| **Lista virtualizada propia** | Miles de filas con DOM constante | Sin API nueva. | Más código (alturas, foco, restaurar scroll). Para cientos, `content-visibility` suele bastar [I]. |
| **`will-change` / capas** | Promover lo que se anima | **36+** (`css/properties/will-change.json`). | Memoria de GPU por capa. |
| **`backdrop-filter`** | Cristal esmerilado | **76+** (`css/properties/backdrop-filter.json`). | Caro en áreas grandes y móviles modestos: usar en áreas pequeñas (barra, mini-player) y el pre-render en el resto. |
| **Blur pre-renderizado con `ctx.filter`** | Fondo cinematográfico barato | `CanvasRenderingContext2D.filter` **52+** (`api/CanvasRenderingContext2D.json`). **Probado:** 0,7 ms para 64×64. | Portadas de otro origen exigen CORS o el canvas queda contaminado. |
| **Evitar layout thrashing** | Frames estables | Técnica. | Requiere auditar el código; **no lo medí**. |
| **Gapless y crossfade con Web Audio** | Sin silencios; mezcla suave | `decodeAudioData` 14+, promesa 49+; `setValueCurveAtTime` 14+; `cancelAndHoldAtTime` 57+; `setTargetAtTime` 24+; `AudioWorklet` 66+ (`api/BaseAudioContext.json`, `api/AudioParam.json`). BCD marca `linearRampToValueAtTime` en Chrome Android como parcial desde la 18 («como `setValueAtTime`»); no sé si sigue vigente, evítala en móvil. | Ver abajo. |
| **Colores de la portada** + temas dinámicos | Fondo y acentos por disco | Canvas `getImageData` universal. `oklch`, `color-mix` **111+** (`css/types/color.json`). **Probado:** soportados. | CORS en portadas externas. Reducir a 64×64. |
| **Háptica `navigator.vibrate`** | Micro-vibración en gestos | **32+**; no funciona en iframes cross-origin desde 55; exige gesto desde 60 (notas en `api/Navigator.json`). | Dentro del iframe srcdoc: no probado. Llamarla desde el padre si falla. |
| **Media Session** | Controles en bloqueo y notificación | `mediaSession` **57+**; `seekto` 78+; `setPositionState` 57+ (`api/MediaSession.json`). **Probado:** existen. | Llamar `setPositionState` al cambiar de pista y tras seek. |
| **Wake Lock** | Pantalla encendida con letras/visualizador | `navigator.wakeLock` **84+** (`api/WakeLock.json`). **No probado:** en mi página no segura salió `false`. | Se libera al ocultar; repedir en `visibilitychange`. En iframe, permisos no verificados. |
| **Pointer Events + inercia** | Cerrar deslizando, arrastrar cola | `setPointerCapture` 55+; `overscroll-behavior: contain` 63+ (`css/properties/overscroll-behavior.json`). | `touch-action: none` en el elemento arrastrable. |
| **Fuentes variables** | Un archivo, pesos continuos | `font-variation-settings` **62+** (`css/properties/font-variation-settings.json`). **Probado:** soportado. | Pesa; en un HTML de 3,7 MB hay que subsetear y embeber. |
| **`prefers-reduced-motion`** | Respetar accesibilidad y degradar | **74+** (`css/at-rules/media.json`). | Aplicarlo también a View Transitions y resortes JS. |
| **`@property`, `@starting-style`, `transition-behavior`** | Animar variables y entradas sin JS | `@property` **85+**; `@starting-style`, `allow-discrete` **117+** (`css/at-rules/property.json`, `starting-style.json`, `transition-behavior.json`). | Animar variables con `background-clip:text` repinta [I]. |
| **120 Hz** | No hay interruptor; Chrome sigue al panel | — | Mantener cada frame bajo ~8 ms. **No medí frames reales.** |

### Gapless y crossfade: dos enfoques

1. **Buffers programados (`AudioBufferSourceNode.start(when)`).** Preciso a nivel de muestra: **probado** en `OfflineAudioContext`, dos buffers de 1 s encadenados con `s2.start(s1.buffer.duration)` dieron 0 muestras erróneas en el empalme (0.5 → 0.25). Coste: decodificar toda la pista. **Medido:** WAV estéreo de 5 min a 44,1 kHz (52,9 MB) → `AudioBuffer` de **105,8 MB**, decodificado en 346 ms. Un FLAC decodificado ocupa lo mismo que el PCM. A 96 kHz serían ~230 MB por pista [I: cálculo mío]. Con la pista actual y la siguiente, son 200+ MB, riesgo de cierre por memoria en un móvil de gama media.
2. **Dos `<audio>` + `createMediaElementSource` + `GainNode`.** Lo que hacen Feishin y Koel (filas 14-16). Poca memoria, compatible con Media Session y con la cadena EQ/limitador de la app. El empalme gapless no es exacto a la muestra y depende de `timeupdate`/`duration`.

**Crossfade (prueba):** `setValueCurveAtTime` con curvas sin/cos; el RMS de dos ruidos sin correlación se mantuvo plano: 0.571 / 0.575 / 0.582 (inicio / medio / final).

### Ejemplos mínimos (míos)

```js
// 1) View Transitions con respaldo y movimiento reducido
function abrirReproductor(cover) {
  const cambiar = () => { cover.style.viewTransitionName = 'portada'; document.body.classList.toggle('player-open'); };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return cambiar();
  document.startViewTransition(cambiar);
}

// 2) Resorte horneado en linear()  (probado: 63 puntos, sobrepaso 1.123)
function resorteLinear(k = 180, c = 14) {
  const dt = 1/60, pts = []; let x = 0, v = 0;
  for (let i = 0; i < 400; i++) {
    v += (-k*(x-1) - c*v) * dt; x += v*dt; pts.push(x.toFixed(3));
    if (i > 10 && Math.abs(v) < .001 && Math.abs(x-1) < .001) break;
  }
  return { easing: `linear(${pts.join(',')})`, duration: pts.length/60*1000 };
}
const r = resorteLinear();
el.animate({ transform: ['translateY(40px)', 'none'] }, { duration: r.duration, easing: r.easing, fill: 'both' });

// 3) Resorte por frame (soltar un gesto con velocidad)
function resorte(el, destino, v0 = 0, k = 170, c = 22) {
  let x = parseFloat(el.dataset.x || 0), v = v0, t0 = performance.now();
  (function paso(t) {
    const dt = Math.min((t - t0)/1000, 1/30); t0 = t;
    v += (-k*(x-destino) - c*v) * dt; x += v*dt;
    el.style.transform = `translate3d(0,${x}px,0)`; el.dataset.x = x;
    if (Math.abs(v) > .05 || Math.abs(x-destino) > .05) requestAnimationFrame(paso);
    else el.style.transform = `translate3d(0,${destino}px,0)`;
  })(t0);
}

// 4) Crossfade equal-power con dos <audio> ya conectados a GainNode
function crossfade(ctx, gSale, gEntra, seg) {
  const n = 64, up = new Float32Array(n), down = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i/(n-1); up[i] = Math.sin(x*Math.PI/2); down[i] = Math.cos(x*Math.PI/2); }
  const t = ctx.currentTime + 0.05;
  gSale.gain.cancelScheduledValues(t);  gSale.gain.setValueCurveAtTime(down, t, seg);
  gEntra.gain.cancelScheduledValues(t); gEntra.gain.setValueCurveAtTime(up,   t, seg);
}

// 5) Fondo desenfocado pre-renderizado UNA vez por canción (probado: 0,7 ms en 64x64)
function fondoDesdePortada(img, canvasFondo) {      // canvasFondo: <canvas width=64 height=64>, escalado por CSS
  const g = canvasFondo.getContext('2d');
  g.filter = 'blur(6px) saturate(1.4) brightness(.7)';
  g.drawImage(img, 0, 0, 64, 64);                   // img con crossOrigin='anonymous' si es externa
}
// CSS: .fondo { position:fixed; inset:0; width:100%; height:100%; transform:scale(1.2); opacity:0; transition:opacity .6s }  .fondo.listo{opacity:1}

// 6) Paleta por mediana de corte (probado: 2,6 ms en 64x64)
function paleta(img, n = 5) {
  const c = new OffscreenCanvas(64, 64), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, 64, 64);
  const d = g.getImageData(0, 0, 64, 64).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i+1], d[i+2]]);
  let cajas = [px];
  while (cajas.length < n) {
    cajas.sort((a, b) => b.length - a.length);
    const b = cajas.shift();
    const rango = [0,1,2].map(k => Math.max(...b.map(p=>p[k])) - Math.min(...b.map(p=>p[k])));
    const k = rango.indexOf(Math.max(...rango));
    b.sort((p, q) => p[k] - q[k]);
    cajas.push(b.slice(0, b.length>>1), b.slice(b.length>>1));
  }
  return cajas.map(b => b.reduce((s,p)=>s.map((v,i)=>v+p[i]), [0,0,0]).map(v => Math.round(v/b.length)));
}

// 7) Media Session con posición
navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album,
  artwork: [{ src: url96, sizes: '96x96', type: 'image/jpeg' }, { src: url512, sizes: '512x512', type: 'image/jpeg' }] });
navigator.mediaSession.setActionHandler('seekto', e => { audio.currentTime = e.seekTime; });
navigator.mediaSession.setPositionState({ duration: audio.duration, position: audio.currentTime, playbackRate: audio.playbackRate });

// 8) Háptica y Wake Lock
navigator.vibrate?.(8);   // solo tras gesto; si el iframe lo bloquea, llamarlo desde el padre
let lock; async function pantallaEncendida(){ try{ lock = await navigator.wakeLock.request('screen'); }catch{} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pantallaEncendida(); });
```

```css
/* Lista de biblioteca */
.fila { content-visibility: auto; contain-intrinsic-size: auto 64px; }

/* Carrusel de inicio: snap + escala por posición, solo transform/opacity */
.carrusel { display:flex; overflow-x:auto; scroll-snap-type:x mandatory; }
.carrusel > .tarjeta { scroll-snap-align:center; flex:0 0 72%; }
@supports (animation-timeline: view()) {
  .tarjeta { animation: foco linear both; animation-timeline: view(inline); animation-range: entry 0% exit 100%; }
  @keyframes foco { 0%,100% { transform: scale(.88); opacity:.55 } 50% { transform: scale(1); opacity:1 } }
}
@media (prefers-reduced-motion: reduce) { *{ animation-duration:.01ms !important; transition-duration:.01ms !important } }
```
El snippet del carrusel no lo ejecuté con scroll real; solo comprobé que `CSS.supports` acepta `scroll-snap-type`, `scroll-snap-stop` y `animation-range`.

---

## Recomendación: 8 técnicas con mejor impacto/esfuerzo (Redmi Note 14, estilo cinematográfico, 8,3 ms)

1. **Fondo de portada con blur pre-renderizado en canvas 64×64 (una vez por canción) + color dominante + fundido de 0,6 s**: el efecto cinematográfico más visible, cuesta ~1 ms una vez y cero por frame (en vez de `backdrop-filter` en vivo).
2. **View Transitions para abrir/cerrar el reproductor** (111+): transición compartida de portada animada por compositor, con respaldo y degradación por interruptor.
3. **Carrusel de Inicio con `scroll-snap` + `animation-timeline: view()`** (115+): escala y opacidad por tarjeta sin listeners ni trabajo en el hilo principal; ataca directamente la parte «Inicio y carrusel».
4. **`content-visibility:auto` + sin sombras/filtros por fila + entrada escalonada solo de filas visibles**: para «Listas y biblioteca», con cientos de canciones.
5. **Resorte horneado en `linear()` para entradas, rebotes y botones** (113+): reemplaza los `ease` genéricos, sospechosos del aspecto «blando» (hipótesis mía; no vi el código del usuario).
6. **Interruptor de efectos (Cinematográfico/Equilibrado/Ligero) + auto-degradación por frames medidos + `prefers-reduced-motion`**: sostiene los 8,3 ms en la GPU modesta y encaja con «que sea personalizable».
7. **Letras con scroll proporcional a la distancia, línea activa con `:has()` y cascada ligera por línea** (solo `transform/opacity`): mejora notable sobre las letras LRCLIB actuales, con costo bajo.
8. **Media Session completa con `setPositionState` y varios tamaños de portada**: pantalla de bloqueo y notificación pulidas, donde más se escucha en el móvil.

Después de probarlas en el teléfono: crossfade equal-power con dos `<audio>` + `GainNode`, háptica y Wake Lock (dependen del comportamiento del iframe `srcdoc`).

---

## Lo que no pude verificar

- **Documentación oficial en prosa** (MDN, web.dev, Chrome Developers, caniuse): bloqueada. Solo usé BCD y pruebas en Chromium.
- **Chrome Android y el Redmi Note 14**: todo se probó en Chromium 158 de escritorio headless. Rendimiento real, 120 Hz, memoria y táctil sin medir. Las especificaciones del Redmi son datos del coordinador [C]; mi.com no se leyó en esta sesión.
- **Iframe `srcdoc`**: View Transitions, Wake Lock, Media Session, `vibrate` y gestos. BCD solo indica que `vibrate` falla en iframes cross-origin; un `srcdoc` normalmente hereda el origen del padre [I], sin probar.
- **Wake Lock y WebCodecs**: ausentes en mi prueba por contexto no seguro; no verifiqué HTTPS.
- **Coste de `backdrop-filter`, `@property` y mesh gradient en GPU Mali-G57/Dimensity**: sin medir.
- **Amberol**: sin acceso. **Sonixd y Better Lyrics**: código sin leer. **Koel**: licencia no verificada.
- **Código del usuario**: no lo vi; las causas del aspecto «blando» son hipótesis.
- **El snippet del carrusel** y los de lista/CSS no se ejecutaron con scroll real.

## Las 5 fuentes más útiles

1. <https://github.com/jeffvli/feishin>: `web-player.tsx` (crossfade, gapless, ReplayGain), `karaoke-animation.css`, `full-screen-player.tsx`.
2. <https://github.com/Steve-xmh/applemusic-like-lyrics>: `utils/spring.ts`, `lyric-player/base/index.ts`, `bg-render/`.
3. <https://github.com/mdn/browser-compat-data>: datos de compatibilidad de MDN, leídos por `raw.githubusercontent.com`.
4. <https://github.com/koel/koel>: `crossfadeService.ts`, `audioService.ts`.
5. <https://github.com/navidrome/navidrome>: `ui/src/hotkeys.js`, `ui/src/audioplayer/Player.jsx`.

Scripts de prueba: `/tmp/claude-0/s/968885005565/scratchpad/inv/t1.js`, `t2.js`, `t3.js`; extractor BCD: `/tmp/claude-0/s/968885005565/scratchpad/bcd.py`.
