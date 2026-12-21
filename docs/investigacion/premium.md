# Qué hace "premium" a un reproductor de música y qué se puede llevar a una PWA (Chrome Android)

Fecha de la investigación: 2026-12-21. Idioma: español.

## 0. Cómo leer este documento (importante: calidad de evidencia)

La red de la sesión solo dejó llegar a GitHub y npm. Apple, Plex, Roon, Spotify, MDN, MacRumors, etc. dieron `ENOTFOUND` o 403 (probado con `curl` y `WebFetch`). Por eso hay tres niveles de evidencia, marcados en cada afirmación:

- **[C] Código leído** en esta sesión: clones locales en `/tmp/claude-0/s/968885005565/scratchpad/inv-premium/` de `Steve-xmh/applemusic-like-lyrics` (AMLL, hoy `amll-dev/…`), `surfbryce/beautiful-lyrics`, `ciderapp/Cider`, `amll-dev/amll-page`. Es la evidencia más fuerte. Cito rutas de archivo.
- **[B] Resumen de WebSearch**: el buscador devolvió una síntesis con URLs. **No pude abrir esas páginas**, así que son fuentes secundarias: el link es real y apareció en los resultados, pero no leí el texto original. Cuando el buscador dijo "no lo encontré", lo reporto como hueco, no como inexistencia.
- **[I] Inferido**: mi criterio técnico (sobre todo la columna "¿Se puede en PWA?"). No lo verifiqué contra MDN/caniuse en esta sesión. Trátalo como hipótesis a probar en el móvil del usuario.

Corrección de licencia: AMLL **no es GPL sino AGPL-3.0** (`/tmp/claude-0/s/968885005565/scratchpad/inv-premium/amll/LICENSE` y `"license": "AGPL-3.0-only"` en `packages/core/package.json`). No copié código; solo describo la técnica con mis palabras. Beautiful Lyrics: no encontré archivo de licencia en la raíz del clon (no verificado).

---

## 1. Rasgos premium por app

### Apple Music
1. **Letras sincronizadas sílaba a sílaba, con voces de fondo y dúos.** Las sílabas se resaltan con la música; las voces simultáneas se animan por separado; en dúos cada cantante va a un lado (izquierda/derecha). [B] https://support.apple.com/en-us/guide/iphone/iphe16e0f316/ios y https://www.apple.com/ca/newsroom/2022/12/apple-introduces-apple-music-sing/
2. **Sing**: deslizador de volumen de la voz original (no la elimina del todo), llegó en iOS 16.2. [B] mismas fuentes.
3. **Traducción y pronunciación de letras** (iOS 26): la traducción se muestra junto a la original; hay guía fonética; no está en Apple TV ni Mac según el resumen. [B] https://appleinsider.com/inside/ios-26/tips/how-to-view-translated-lyrics-in-apple-music, https://www.lowyat.net/2025/368263/apple-music-ios-26-lyrics-translation-pronunciation-automix-more/
4. **Portada animada a pantalla completa** (iOS 17): la imagen en movimiento se desvanece hacia la zona de controles; opciones Activada / Desactivada / Solo Wi-Fi; no se reproduce con batería baja o mala red; en iOS 26 puede tomar la pantalla de bloqueo. [B] https://artists.apple.com/support/5333-ios-17-whats-new, https://www.macrumors.com/2023/06/06/apple-music-on-ios-17/, https://9to5mac.com/2025/06/11/apple-music-brings-your-lock-screen-to-life-with-new-ios-26-look/
5. **AutoMix** (iOS 26) sustituye al crossfade simple: analiza tono y tempo, cambia velocidad y alinea tiempos; a veces solo recorta silencios o hace un crossfade normal; la pantalla muestra "Mixing". El usuario elige AutoMix, Crossfade o nada. [B] https://www.macrumors.com/2025/06/12/ios-26-automix-apple-music/, https://www.macrumors.com/guide/ios-26-music/
6. **Replay**: resumen anual como presentación animada con diseños compartibles y categorías nuevas (Descubrimiento, Lealtad, Regresos) en 2025. [B] https://www.macrumors.com/2025/12/02/apple-music-replay-2025-fully-available/
7. **Mini-reproductor** (iOS 26): se desliza para cambiar de canción y se encoge al hacer scroll. [B] https://www.macrumors.com/guide/ios-26-music/ (vía resumen).
- Hueco: **fondo animado con degradado de la portada** de Apple Music: ninguna fuente que llegué a ver lo describe. Solo hay una mención de "fondo difuminado" detrás de la portada animada. La técnica la entiendo por AMLL, que lo imita (sección 3).

### Spotify
1. **Canvas**: bucle vertical de 3–8 s que reemplaza la portada; MP4/JPG de 720–1080 px de alto; sin sincronía con letras; se puede apagar en Ajustes > Contenido y pantalla. [B] https://artists.spotify.com/help/article/canvas-guidelines, https://techcrunch.com/2019/10/10/get-ready-to-see-more-looping-videos-on-spotify-as-canvas-launches-into-beta/
2. **Botón "Mix"** (Premium): transiciones con volumen, EQ y curvas de efecto; encendible/apagable. El nombre "Automix" no se confirmó. [B] https://newsroom.spotify.com/2025/12/29/year-in-features/
3. **Wrapped 2025 "multijugador"** (experiencia compartida). [B] https://techcrunch.com/2025/12/03/spotifys-2025-wrapped-becomes-a-multiplayer-experience/
4. **Smart Shuffle** (añade pistas similares en tu lista; se activa desde el botón de aleatorio) y **Jam** (sesión de escucha compartida en tiempo real). [B] https://newsroom.spotify.com/tag/smart-shuffle
- Hueco: color de tarjeta de letras y créditos de Spotify: el buscador no devolvió nada.

### Plexamp
1. **Fondos "UltraBlur"**: degradado de varios colores tomado de la portada, fijo o cambiante con el álbum; estilos Dark/Light/Smooth. Un post de Plex explica que difuminar portadas es más difícil que fanart porque llevan texto y bordes. [B] https://forums.plex.tv/t/how-to-plexamp-4-6-1-settings/724870 (la mención a Medium viene del mismo resumen)
2. **Sweet Fades**: no es un fundido fijo; analiza el final de la pista actual y el inicio de la siguiente para decidir cuándo y cómo fundir; ajuste "Longest Fade" de 5 a 30 s. [B] https://forums.plex.tv/t/plexamp-always-sweet-fades-crossfades-album-tracks/933027
3. **Loudness leveling** basado en EBU R128 (análisis en servidor), activado por defecto según un usuario. [B] https://www.plex.tv/plexamp/
4. **Análisis sónico**: radios de pistas/álbumes "sónicamente similares", Guest DJ, Sonic Sage (playlists por descripción; requiere clave de OpenAI; Plex Pass). [B] https://www.plex.tv/plexamp/
5. **Visualizador "Soundprint"**: perfil de loudness (~50 segmentos) + colores clave de la portada. [B] https://forums.plex.tv/t/level-dynamic-issue/280521/1 (a través del resumen)

### Roon
1. **Ruta de señal (signal path)**: luz de color con detalle por etapa al hacer clic. Colores: amarillo = baja calidad (con pérdida), verde = alta calidad, púrpura = lossless, azul brillante = "Enhanced" (hay procesamiento pedido por el usuario: DSP, nivelación de volumen). Roon muestra lo que reporta el endpoint. [B] https://help.roonlabs.com/portal/en/kb/articles/faq-what-is-signal-path, https://kb.roonlabs.com/Signal_Path, https://blog.roonlabs.com/signal-path
2. Crossfade activo hace que el camino pase a "Enhanced" (hay un hilo sobre eso). [B] https://community.roonlabs.com/t/lossless-vs-enhanced-signal-path-while-using-crossfade/127367
- Hueco: "Focus", créditos y biografías de Roon: no devolvió nada.

### Android audiófilo (Poweramp, Symfonium, Neutron, USB Audio Player PRO)
1. **Poweramp**: EQ gráfico de 10 bandas (hasta 32 y modo paramétrico en builds posteriores; la web habla de 64 bandas), crossfade, gapless, ReplayGain, DVC, tubería de 64 bits, skins con fuentes/esquinas/estilo de barra, y barra de búsqueda tipo "wave" (forma de onda) en v3. [B] https://powerampapp.com/, https://apkmirror.com/apk/max-mp/poweramp/poweramp-v3-build-816-play-release (barra wave: "added wave seekbar, can be also static via Skin options")
2. **Symfonium**: fundidos configurables y luego **"Smart Fades"** (evolución del crossfade; experimental; necesita extraer formas de onda); EQ paramétrico 10 a 64 bandas con importación AutoEQ; EQ gráfico de 5/10/15/31 bandas; ReplayGain en modo Hi-Res; "letras sobre la portada" con pantalla siempre encendida; opción de ocultar traducciones. [B] https://support.symfonium.app/t/version-12-3-0-released/7933, https://support.symfonium.app/t/version-13-7-0-beta-3/11920, https://support.symfonium.app/t/version-13-7-0-beta-4/11937
3. **USB Audio Player PRO**: driver USB propio que evita el mezclador de Android (bit-perfect, DoP, DSD). Solo aplicable a nativo. [B] https://sourceforge.net/software/product/USB-Audio-Player-PRO/
4. **Neutron**: motor de 32/64 bits hasta 32 bit/384 kHz según DAC. [B] https://www.slashgear.com/1662737/apps-android-high-resolution-audio-full-quality
- Hueco: nada específico de Neutron en UI.

### Tidal / Qobuz
1. Niveles de calidad (Tidal: Low 320 kbps, High 16/44.1 FLAC, Max 24/192) y Dolby Atmos solo en Tidal. [B] https://www.soundguys.com/tidal-vs-qobuz-140740/, https://www.digitaltrends.com/home-theater/what-is-qobuz (Tidal dejó MQA)
2. **Créditos completos** (Tidal) y **folletos digitales con notas de producción** (Qobuz). [B] https://www.whathifi.com/qobuz/sublime-plus/review
- Hueco: nombres exactos y aspecto de las insignias: no confirmados.

### iOS de autor (Doppler, Marvis Pro)
1. **Doppler**: diseño que "se adapta a la música" (color de la portada), edición de portada y metadatos sin sincronizar, widgets, Liquid Glass. [B] https://apps.apple.com/app/id1468459747
2. **Marvis Pro**: muy personalizable; velocidad de reproducción en el reproductor; portada grande opcional; un reseñista pidió un fondo en movimiento tipo Apple Music y el desarrollador dijo que lo ha considerado. [B] https://apps.apple.com/app/marvis-pro/id1447768809
- Hueco: Albums y Soor no aparecieron en ningún resultado.

### Referencias web abiertas
- **AMLL** [C]: reproductor de letras DOM + fondo WebGL (malla) estilo Apple Music iPad. `README.md` del clon.
- **Beautiful Lyrics** (Spicetify) [C]: letras por sílaba, voces de fondo y laterales, romanización por idioma, vistas Page/Cinema/Fullscreen, fondo dinámico desde la portada con shader en Three.js. `/tmp/claude-0/s/968885005565/scratchpad/inv-premium/beautiful-lyrics/README.md`
- **Cider**: solo confirmé que existe una vista de letras (`src/renderer/views/components/lyrics-view.ejs`); no la analicé a fondo.

---

## 2. Tabla consolidada

Leyenda de fuente: [C] = leído en código (ruta bajo `inv-premium/`); [B] = resumen de búsqueda (URL del resultado, no abierta); [I] = inferido. Web: sí/parcial/no. Esfuerzo y impacto son mi estimación [I] para esta app concreta (HTML único, JS puro, Web Audio ya hecha, LRCLIB, Three.js ya presente).

Orden: mayor impacto/esfuerzo primero.

| # | Rasgo premium | App(s) | Cómo se ve/funciona (concreto) | Fuente | ¿PWA Chrome Android? (técnica web) | Esfuerzo | Impacto (1–5) |
|---|---|---|---|---|---|---|---|
| 1 | Desenfoque de letras por distancia a la línea activa | Apple Music (imitado por AMLL, Beautiful Lyrics) | Línea activa nítida; las demás con `blur(1+distancia px)` (AMLL, ×0.8 en pantallas ≤1024 px) o `distancia×1.25 px` con tope a 4 líneas (Beautiful Lyrics); sin blur mientras el dedo arrastra | [C] amll `lyric-player/base/index.ts` `resolveBlurLevel`; beautiful-lyrics `LyricsScroller.ts` `DetermineLyricBlur` | Sí: `filter: blur()` con transición 0.4 s; limitar a ~6 líneas visibles por rendimiento | Bajo | 5 |
| 2 | Línea inactiva a 97 % de escala, activa a 100 % | AMLL | Escala con resorte (masa 2, amort. 25, rigidez 100); `transform-origin` a la izquierda; líneas de fondo a 75 % | [C] amll `base/group.ts`, `base/index.ts` | Sí: `transform: scale()` | Bajo | 4 |
| 3 | Scroll de letras con resorte, con rigidez según el hueco entre líneas | AMLL | Rigidez 170–220 y amortiguación 2.2·√rigidez en reproducción; 90/15 al saltar o en interludios; 140/22 al acabar | [C] amll `lyric-player/base/spring.ts` | Sí: integrador de resorte propio (~40 líneas) escribiendo `translateY` en rAF | Medio | 5 |
| 4 | Retardo escalonado de 50 ms entre líneas al mover | AMLL | Cada línea siguiente arranca 0.05 s más tarde; el retardo se divide por 1.05 por línea tras la activa; se desactiva al saltar/scroll/redimensionar | [C] amll `base/index.ts` (~l. 967–995), `base/consts.ts` | Sí: `setTimeout` o retardo en el resorte | Bajo | 4 |
| 5 | Atenuación de líneas no activas (opacidad) | AMLL, Beautiful Lyrics | AMLL: activa 0.85 en bloque, resto 1 con máscara; sin sincronía por palabra, 0.2; líneas ya cantadas pueden ocultarse (1e-4) | [C] amll `resolveOpacity` | Sí: `opacity` | Bajo | 3 |
| 6 | Relleno palabra por palabra con borde suave (máscara degradada que avanza) | Apple Music, AMLL | `mask-image` lineal con zona de fundido de 0.5 × altura de línea; brillante 1.0 / apagado 0.4 (o 0.2 en inactivas); la posición avanza a velocidad ancho/duración de la palabra | [C] amll `animation/mask/animator-calc.ts`, `utils.ts`, `lyric-player.module.css` | Sí: `mask-image`/`-webkit-mask` + `mask-position` animada (Web Animations o variable CSS por frame) | Medio | 5 |
| 7 | Énfasis en palabras largas: crece, flota y brilla letra a letra | AMLL, Beautiful Lyrics | AMLL: solo palabras ≥1 s; escala hasta 1+0.1·amount (amount ≤1.2), `text-shadow` de hasta 0.3 em, subida de ≈0.05 em; la última palabra de línea ×1.6. Beautiful Lyrics: escala 0.95→1.025→1, subida ±1/60 del tamaño, brillo; solo si dura ≥1 s y ≤12 caracteres | [C] amll `animation/emphasize/index.ts`, `float/index.ts`; beautiful-lyrics `SyllableVocals.ts` | Sí: Web Animations por letra; coste medio en listas largas, mantenerlo solo en la línea activa | Medio | 5 |
| 8 | Puntos de interludio "respirando" | AMLL, Apple Music | Tres puntos con opacidad 0.2→0.9, entrada escalonada de 80 ms, fundido de 750 ms; se llenan en orden durante el hueco instrumental | [C] amll `base/interlude-dots.ts`, `dom/interlude-dots.ts` | Sí | Bajo | 4 |
| 9 | Fondo de degradado fluido desde la portada (malla en WebGL) | Apple Music (imitado), AMLL | Rejilla de puntos de control (p. ej. 5×5) que se deforma; textura de portada pre-procesada; rotación lenta; viñeta; ruido anti-banding; fundido entre álbumes con `easeInOutSine`; tope de 60 FPS | [C] amll `bg-render/mesh-renderer/*` | Sí: WebGL 1; ya hay Three.js. Pausar en segundo plano y bajar a 30 FPS en móvil | Medio | 5 |
| 10 | Pre-procesado de la portada para el fondo | AMLL | Contraste×0.4 → saturación×3 → contraste×1.7 → brillo×0.75, luego difuminar; así los colores quedan vivos pero oscuros para que el texto blanco lea bien | [C] amll `mesh-renderer/index.ts` (~l. 1236–1270) | Sí: canvas pequeño (p. ej. 32–64 px) + `getImageData` o `ctx.filter` | Bajo | 5 |
| 11 | Fondo rotando con círculos de color (más ligero que malla) | Beautiful Lyrics | Shader con portada difuminada, tres círculos + uno de fondo, rotación `Time × -0.25` | [C] beautiful-lyrics `LyricViews/Shaders.ts` | Sí: más barato que malla; alternativa CSS con 3–4 `radial-gradient` animados | Bajo | 4 |
| 12 | Fundido al cambiar de portada/color (sin saltos) | Apple Music, AMLL, Plexamp | Dos capas de fondo que se cruzan (alpha con ease) en ~1 s; colores no cambian de golpe | [C] amll mesh (alpha por estado); [B] Plexamp UltraBlur cambia con el álbum | Sí: dos canvas o dos texturas con `opacity` | Bajo | 4 |
| 13 | Insignia de calidad con formato real (FLAC 16/44.1, M4A, Opus…) | Tidal, Qobuz, Roon, Apple (Lossless) | Pastilla discreta junto al título con códec, profundidad de bits y frecuencia; "Hi-Res" si >44.1/16 | [B] https://www.soundguys.com/tidal-vs-qobuz-140740/ (niveles) | Sí: leer cabecera con `decodeAudioData` (`sampleRate`) o metadatos (mp3/flac/m4a) con parser JS | Bajo | 4 |
| 14 | Ruta de señal visible (etapas y colores) | Roon | Panel con la cadena: archivo → decodificador → EQ → limitador → normalización → salida; luz verde/púrpura/azul según procesado | [B] https://help.roonlabs.com/portal/en/kb/articles/faq-what-is-signal-path | Sí, es una vista de lo que ya haces: la app conoce su propio grafo de Web Audio. No puede saber el DAC/Bluetooth real | Medio | 4 |
| 15 | Normalización con indicador de ganancia | Plexamp, Poweramp, Symfonium | Plexamp: EBU R128 (LUFS) y activado por defecto; Symfonium/Poweramp: ReplayGain. Mostrar "−3.2 dB aplicado" | [B] https://www.plex.tv/plexamp/; https://powerampapp.com/ | Sí: ya existe LUFS; falta mostrar el valor y avisar si el limitador actuó | Bajo | 3 |
| 16 | Crossfade inteligente según final/inicio reales | Plexamp (Sweet Fades), Symfonium (Smart Fades) | Analiza silencio/volumen al final de una y al inicio de otra; duración 5–30 s ajustable | [B] https://forums.plex.tv/t/plexamp-always-sweet-fades-crossfades-album-tracks/933027; https://support.symfonium.app/t/version-12-3-0-released/7933 | Parcial: dos fuentes con `GainNode` y rampas; el análisis de silencio de cola/inicio con `decodeAudioData` es costoso con FLAC grandes (analizar solo 20–30 s de cada extremo) | Alto | 5 |
| 17 | AutoMix: igualar tempo/tono y mezclar | Apple Music (iOS 26) | Cambia velocidad, alinea tiempos, a veces solo recorta silencios; indicador "Mixing"; elegible vs crossfade | [B] https://www.macrumors.com/2025/06/12/ios-26-automix-apple-music/ | Parcial/difícil: `playbackRate` con `preservesPitch` y detección de BPM; resultados dudosos (incluso Apple a veces degrada a crossfade) | Alto | 4 |
| 18 | Recorte automático de silencios en bordes | Apple Music AutoMix, Symfonium | Quita silencio inicial/final antes de unir pistas | [B] macrumors (AutoMix) y Symfonium (nota "skipping silences") | Sí/parcial: medir RMS en extremos y saltar con `currentTime` | Medio | 3 |
| 19 | Letras traducidas debajo de la original, con pronunciación | Apple Music, Symfonium | Línea original + traducción más tenue; guía fonética | [B] https://appleinsider.com/inside/ios-26/tips/how-to-view-translated-lyrics-in-apple-music | Parcial: LRCLIB no trae traducción; romanización local para JA/KO/ZH sí es viable; traducción requiere servicio externo | Medio | 3 |
| 20 | Romanización por idioma (activable) | Beautiful Lyrics | Interruptor por idioma (chino, japonés, coreano) que muestra la lectura fonética | [C] beautiful-lyrics `README.md` | Parcial: depende de tablas/librería; peso notable en un único HTML | Medio | 2 |
| 21 | Voces de fondo y dúos (lados) | Apple Music, AMLL, Beautiful Lyrics | Voz de fondo más pequeña (75 %), con su propio resorte y subida; dúo alinea a la derecha | [C] amll `base/group.ts` (75 %), `lyric-player.module.css` (`.lyricDuetLine { text-align: right }`); [B] Apple Sing | Parcial: eLRC de LRCLIB puede o no marcar el agente; si falta, no hay datos | Medio | 3 |
| 22 | Portada animada (bucle de vídeo) a pantalla completa | Apple Music, Spotify Canvas | Vídeo en bucle bajo/en vez de la portada, se funde hacia los controles; opción solo Wi-Fi; se desactiva con batería baja | [B] https://artists.apple.com/support/5333-ios-17-whats-new; https://artists.spotify.com/help/article/canvas-guidelines | Sí si hay fuente de vídeo: `<video muted loop playsinline>`; el problema es **conseguir** el vídeo (no hay API pública); alternativa: "movimiento Ken Burns" sobre la portada o el fondo de malla | Medio | 3 |
| 23 | Resumen anual con presentación animada y tarjetas compartibles | Apple Music Replay, Spotify Wrapped | Diapositivas animadas con top canciones/artistas/géneros, categorías nuevas (descubrimiento, lealtad, regresos) y exportación como imagen | [B] https://www.macrumors.com/2025/12/02/apple-music-replay-2025-fully-available/; https://newsroom.spotify.com/2025/12/29/year-in-features/ | Sí: tienes "Tu resumen"; falta narrativa por tarjetas + `canvas.toBlob` + Web Share API | Medio | 5 |
| 24 | Transición del mini-reproductor al reproductor completo | Apple Music | Portada y título "viajan" entre mini y pantalla completa; el mini se desliza para cambiar de pista | [B] https://www.macrumors.com/guide/ios-26-music/ | Sí: View Transitions API (Chrome 111+) o FLIP manual con `transform`. Con el reproductor en iframe, la transición debe ocurrir dentro del iframe (View Transitions no cruza documentos) [I] | Medio | 5 |
| 25 | Gesto de arrastrar para cerrar la pantalla completa, con inercia | Apple Music, apps de autor | La hoja sigue el dedo, escala y redondea esquinas, vuelve o se cierra según velocidad | [I] | Sí: Pointer Events + resorte; `touch-action: none` | Medio | 4 |
| 26 | Háptica en acciones (play, seek, cambio de pista) | iOS en general (no verificado para apps concretas) | Vibración corta en toques clave | [I] | Sí en Chrome Android: `navigator.vibrate(10)`. No existe en iOS. Usar muy poco | Bajo | 3 |
| 27 | Barra de búsqueda con forma de onda | Poweramp v3 | La barra muestra la forma de onda real; modo estático o animado | [B] apkmirror v3-build-816 | Sí: calcular picos con `decodeAudioData` (pista local) o análisis en Worker; cachear en IndexedDB | Medio | 4 |
| 28 | Tipografía y números estables en estados de tiempo | Apple Music, Spotify (no verificado) | Cifras de ancho fijo en tiempos, jerarquía título/artista | [I] | Sí: `font-variant-numeric: tabular-nums`, `font-feature-settings` | Bajo | 3 |
| 29 | Créditos y notas del álbum | Tidal, Qobuz, Roon | Compositores, productores, ingenieros, folletos | [B] https://www.whathifi.com/qobuz/sublime-plus/review | Parcial: depende de metadatos; MusicBrainz tiene API pública con CORS [I, no verificado]; los archivos locales suelen no traer créditos | Alto | 2 |
| 30 | Ecualizador con curva dibujada en vivo y presets | Poweramp, Symfonium | EQ gráfico 10 bandas (Poweramp), paramétrico hasta 64 con AutoEQ (Symfonium) | [B] https://support.symfonium.app/t/version-13-7-0-beta-3/11920 | Sí: ya tienes EQ de 5/10 bandas; falta pintar la curva con `getFrequencyResponse()` | Bajo | 3 |
| 31 | Portadas y colores dominantes para tintar la interfaz | Doppler, Plexamp, Apple | La UI toma el color de la portada (acentos, botones) | [B] https://apps.apple.com/app/id1468459747 ("el diseño se adapta a tu música"); Plexamp UltraBlur | Sí: k-means o histograma en canvas pequeño (AMLL trae su propio módulo `bg-render/palette`) | Bajo | 4 |
| 32 | Pausar animaciones cuando la pestaña está oculta | AMLL | Recorta el delta de frame a 100 ms para evitar saltos al volver; escucha visibilidad de página | [C] amll `base/consts.ts` (`MAX_FRAME_DELTA`), `base/index.ts` (`onPageShow`) | Sí: `visibilitychange` | Bajo | 3 |
| 33 | `content-visibility`, `contain` y `will-change` en líneas de letras | AMLL | Cada línea con `contain: layout style paint; content-visibility: auto; will-change: transform` | [C] amll `styles/lyric-player.module.css` | Sí; clave en móviles medios | Bajo | 3 |
| 34 | Línea activa al 35 % de la altura | AMLL | La línea en foco queda a 0.35 de la altura del panel, no centrada | [C] amll `base/index.ts` (`alignPosition: 0.35`) | Sí | Bajo | 3 |
| 35 | Tocar una línea para saltar con feedback (hover/pulsación) | AMLL | Fondo `#fff1` al pasar; salto con resorte lento | [C] amll `lyric-player.module.css` | Sí | Bajo | 3 |
| 36 | Pantalla encendida mientras se ven las letras | Symfonium | Opción "mantener pantalla encendida" en modo letras sobre portada | [B] https://support.symfonium.app/t/version-13-7-0-beta-4/11937 | Sí: Screen Wake Lock API en Chrome Android | Bajo | 3 |
| 37 | Controles del sistema con portada y progreso | Apple Music, todas | Notificación/pantalla de bloqueo con portada y barra | [I] | Sí: Media Session API (`metadata.artwork`, `setPositionState`) | Bajo | 4 |
| 38 | Visualizador reactivo con perfil de loudness y colores de portada | Plexamp (Soundprint) | Dibuja ~50 segmentos de loudness con colores de la portada | [B] https://forums.plex.tv/t/level-dynamic-issue/280521/1 | Sí: `AnalyserNode` + canvas; ya tienes Three.js | Medio | 3 |
| 39 | Radio/cola "similar" por análisis | Plexamp, Spotify Smart Shuffle | Añade pistas parecidas por análisis de audio | [B] https://www.plex.tv/plexamp/; https://newsroom.spotify.com/tag/smart-shuffle | Parcial: sin servidor, solo con tus propias etiquetas/estadísticas ("parecido a lo que más oyes") | Alto | 3 |
| 40 | Personalización de diseño (tamaño de portada, esquinas, fuentes) | Poweramp, Marvis Pro, Doppler | Ajustes de fuentes, esquinas, estilo de barra, portada oculta | [B] https://powerampapp.com/; https://apps.apple.com/app/marvis-pro/id1447768809 | Sí: variables CSS + `localStorage` | Medio | 3 |
| 41 | Niveles de calidad/ahorro de datos y "solo Wi-Fi" para animaciones | Apple Music | Animación solo con Wi-Fi/batería suficiente | [B] https://artists.apple.com/support/5333-ios-17-whats-new | Parcial: Battery Status API ya no está en Chrome estable de forma general [I]; Network Information API (`navigator.connection`) en Chrome Android sí | Bajo | 2 |
| 42 | Bit-perfect/USB DAC exclusivo | USB Audio Player PRO, Poweramp, Neutron | Salta el mezclador de Android | [B] https://sourceforge.net/software/product/USB-Audio-Player-PRO/ | **No**: el navegador no puede evitar el mezclador del sistema | n/a | 1 |

---

## 3. Técnicas de letras y fondo tipo Apple Music (AMLL y Beautiful Lyrics)

Todo lo de esta sección sale de código **leído** [C], explicado con mis palabras. Rutas en `/tmp/claude-0/s/968885005565/scratchpad/inv-premium/amll/packages/core/src/` (abreviado `amll:`) y `…/beautiful-lyrics/Extension/Source/` (abreviado `bl:`).

### 3.1 Física de resortes
- AMLL usa un resorte amortiguado resuelto de forma analítica (no por pasos), con masa, amortiguación y rigidez, tomado de un módulo MIT de terceros. `amll:utils/spring.ts`. Cada línea tiene sus resortes de posición Y y de escala.
- **Posición vertical, valores base**: masa 0.9, amortiguación 15, rigidez 90 (`amll:lyric-player/base/index.ts` l. ~186).
- **Política dinámica** (`amll:lyric-player/base/spring.ts`): en reproducción normal, la rigidez va de **170 a 220** según el hueco entre la línea y la anterior (100–800 ms: huecos cortos → más rígido y rápido; se usa la raíz quinta, exponente 0.2, para que casi siempre quede alto). Amortiguación = **2.2 × √rigidez** (≈ 28.7 con 170; ≈ 32.6 con 220; relación de amortiguamiento ≈ 1.1, es decir, casi sin rebote). Modo lento (al saltar en la canción, en interludios, primera/última línea): rigidez 90, amort. 15. Modo medio (fin de canción): 140 / 22.
- **Escala**: masa 2, amortiguación 25, rigidez 100. Fondo/voz secundaria: 1 / 20 / 50. Líneas inactivas a **97 %**, activa a 100 %, voz de fondo a **75 %** (`amll:base/group.ts`).
- **Retardo escalonado**: 0.05 s acumulativo por línea visible; desde la línea activa hacia abajo, el incremento se divide por 1.05 en cada línea (la cascada se acelera). Se desactiva al saltar, arrastrar o redimensionar (`amll:base/consts.ts` define la estrategia por motivo; `amll:base/index.ts` ~l. 967).
- Durante el arrastre con el dedo, la posición Y "salta" sin resorte para que siga al dedo (`snapPosY`).
- Beautiful Lyrics usa otro modelo de resorte (parámetros frecuencia/amortiguación, tomado de una librería de Roblox): escala con frecuencia 0.6–0.7 y amortiguación ≈0.7; subida Y con frecuencia 0.4 y amortiguación 1.25; brillo 0.5/1. **Cuidado**: en el código, el constructor es `(inicio, frecuencia, amortiguación)` pero las constantes se pasan en orden `(Damping, Frequency)`, así que los nombres parecen invertidos; esto lo deduzco leyendo, no lo probé [I]. `bl:Modules/LyricsRenderer/Components/SyllableVocals.ts`, `Universal/Modules/Spring.ts`.

### 3.2 Desenfoque, opacidad y escala por distancia
- AMLL: desenfoque en px = **1 + distancia en líneas** a la línea de foco (0.8× si el ancho ≤1024), 0 para las activas y mientras se toca la pantalla; filtro con transición CSS de 0.4 s (`amll:lyric-player/base/index.ts` `resolveBlurLevel`; `lyric-player.module.css` `transition: opacity 0.4s, filter 0.4s`).
- Beautiful Lyrics: **1.25 px por línea de distancia**, con tope en 4 líneas (≈5 px) (`bl:Modules/LyricsRenderer/LyricsScroller.ts` l. 21–22 y `DetermineLyricBlur`).
- Opacidad AMLL: línea resaltada 0.85; resto 1 (o 0.2 si la letra no es dinámica); las líneas ya pasadas pueden quedar casi invisibles si se configura (`hidePassedLines`).

### 3.3 Relleno palabra a palabra (el "brillo que avanza")
- Cada palabra lleva una **máscara de degradado lineal**: tramo "brillante" con alfa 1 y tramo "apagado" con alfa 0.4 (0.2 en líneas no activas). El borde del fundido mide **0.5 × la altura de línea** (`wordFadeWidth = 0.5`). La máscara es 2 + (ancho del fundido relativo) veces más ancha que la palabra y se desplaza con `mask-position` a velocidad = ancho de palabra / duración. (`amll:lyric-player/dom/animation/mask/*`, `base/index.ts` l. 284)
- Hay dos implementaciones: Web Animations API (preferida) y un **respaldo con `calc()` + variable CSS `--amll-player-time`** actualizada cada frame.
- Una línea de la ventana vecina de 2 líneas antes/después conserva su "capa de brillo" para que el barrido no se corte al salir (`BRIGHTNESS_WINDOW_LINES`).

### 3.4 Énfasis en palabras largas
- AMLL (`amll:dom/animation/emphasize/index.ts`, `float/index.ts`): para palabras de ≥1 s, descompone en letras. `amount` depende de la duración (`d/2000`, al cubo si <1, raíz si >1, ×0.6, tope 1.2); `blur` (brillo) análogo con `d/3000`, ×0.5, tope 0.8. La última palabra de la línea: amount ×1.6, brillo ×1.5, duración ×1.2. Cada letra: escala hasta `1 + 0.1·amount`, desplazamiento horizontal y subida de ≈0.025·amount em, `text-shadow: 0 0 min(0.3, brillo·0.3)em` blanco. Las palabras normales suben 0.05 em (0.1 si son voz de fondo) con `ease-out` y `composite: add`. Curvas de aceleración tipo Bézier (0.2,0.4,0.58,1) entrada y (0.3,0,0.58,1) salida con punto medio 0.5.
- Beautiful Lyrics: escala 0.95 → **1.025 al 70 %** → 1; subida de +1/100 a −1/60 del tamaño de fuente (pico al 90 %); brillo sube a 1 al 15 % y se mantiene hasta el 60 %. Solo si dura ≥1 s y tiene ≤12 caracteres.

### 3.5 Fondo
- **AMLL malla** (`amll:bg-render/mesh-renderer/*`): rejilla de puntos de control (p. ej. 5×5, con puntos movidos y con vectores de rotación/escala por punto) que deforma una textura de portada. Cada vértice lleva color. El fragmento rota la UV con `u_sinAngle/u_cosAngle` (ángulo = tiempo + volumen×2), aplica un efecto de "volumen" (acerca la imagen con la intensidad del audio), viñeta (`smoothstep(0.8, 0.3, distancia)`, máscara 0.6–1.0) y **ruido de dithering** para evitar bandas. El cambio de canción mezcla estados con `easeInOutSine`. Tope de FPS configurable (60 por defecto).
- **Pre-procesado de portada**: contraste 0.4 → saturación 3.0 → contraste 1.7 → brillo 0.75 → desenfoque (`mesh-renderer/index.ts` ~l. 1236–1270). Resultado: color intenso pero oscuro.
- **Beautiful Lyrics**: shader con la portada ya desenfocada y círculos de color (centro, izquierda, derecha, fondo) que rotan despacio; `backdrop-filter: blur(10px)` en paneles (`bl:LyricViews/Shaders.ts`, `style.scss`).
- Otras piezas en AMLL: extracción de paleta (kmeans, histograma, octree) en `bg-render/palette/`.

### 3.6 Interludio
Tres puntos: opacidad 0.2 → 0.9 en el punto activo, entrada con fundido de 750 ms y retardo de 80 ms entre puntos; el tercero tiene 750 ms de cola; un hueco menor al tiempo de entrada no muestra puntos (`amll:base/interlude-dots.ts` constantes).

Aviso de licencia: AMLL es AGPL-3.0. Para esta app personal no hay problema de uso, pero si se copia código o se distribuye hay obligaciones; reimplementar las ideas con tus propios números es seguro.

---

## 4. Top 12 recomendaciones para esta app

1. **Fondo de degradado fluido desde la portada** (pre-procesado contraste/saturación/brillo + malla o 3–4 círculos radiales con rotación lenta + dithering): es lo primero que se percibe y ya tienes Three.js.
2. **Desenfoque por distancia a la línea activa** (1 + distancia px, tope ~5, sin blur mientras se arrastra): es el cambio más barato con efecto "esto es Apple Music" inmediato.
3. **Scroll de letras con resorte** (rigidez 170–220, amortiguación 2.2·√rigidez, modo lento al saltar): da sensación física que ningún `scroll-behavior: smooth` iguala.
4. **Barrido de máscara degradada por palabra** a partir de tu eLRC: ya tienes los tiempos por palabra, solo falta el borde suave de 0.5 de altura.
5. **Énfasis solo en palabras largas** (≥1 s: escala, subida y brillo por letra): da los "momentos wow" sin costar rendimiento si se aplica solo a la línea activa.
6. **Insignia de calidad real + panel de "ruta de señal"** dibujado desde tu propio grafo de Web Audio (códec, bits/frecuencia, EQ, limitador, ganancia LUFS aplicada): diferencia audiófila visible y casi gratis porque ya tienes los datos.
7. **Resumen anual en tarjetas animadas y compartibles** a partir de "Tu resumen": es el rasgo con más impacto emocional de Apple/Spotify.
8. **Transición mini-reproductor ↔ pantalla completa** con View Transitions o FLIP y gesto de arrastrar con inercia: lo que más separa una app web de una nativa.
9. **Crossfade inteligente** (dos fuentes, rampas de ganancia, analizando solo 20–30 s de cada extremo): equivale a Sweet Fades/Smart Fades y es lo más "premium" en audio; deja AutoMix real (BPM) para el final.
10. **Colores de acento tomados de la portada** en toda la interfaz (botones, barra de progreso, tarjetas): coherencia visual con coste bajo.
11. **Barra de progreso con forma de onda** calculada una vez y cacheada en IndexedDB: detalle de audiófilo muy visible.
12. **Microdetalles**: `navigator.vibrate` mínimo, Media Session con portada, Wake Lock en letras, `tabular-nums` en tiempos, `prefers-reduced-motion` y `content-visibility` en líneas: el pulido es lo que se nota en el uso diario.

---

## 5. Lo que no pude verificar

- **No pude abrir ninguna fuente fuera de GitHub/npm.** Todo lo marcado [B] viene de resúmenes del buscador. Si el usuario quiere citas literales, hay que permitir `support.apple.com`, `www.macrumors.com`, `9to5mac.com`, `support.plex.tv`/`forums.plex.tv`, `kb.roonlabs.com`, `artists.spotify.com`, `newsroom.spotify.com` y `developer.mozilla.org` en la red de la sesión y repetir la lectura.
- **Fondo animado con degradado de Apple Music** (el real, no AMLL): no hay fuente que lo describa; la técnica la conozco solo por AMLL.
- **Spotify**: color de tarjeta de letras, créditos, nombre "Automix" y su funcionamiento exacto: sin resultado.
- **Roon**: "Focus", créditos y biografías: sin resultado.
- **Tidal/Qobuz**: aspecto y nombre exactos de las insignias en la app: sin resultado.
- **Albums, Soor**: no aparecieron. Marvis Pro y Doppler: solo fichas de App Store y comentarios.
- **Poweramp**: la barra "wave" aparece en notas de versión de APKMirror (resumen de la búsqueda), pero no vi imágenes. Neutron: sin detalle de interfaz.
- **Háptica**: no encontré fuente sobre el uso de vibración háptica en ningún reproductor concreto; la recomendación de `navigator.vibrate` es [I].
- **Columna "¿Se puede en PWA?"**: es mi criterio técnico, no verificado en esta sesión contra MDN/caniuse ni probado en el móvil. Los puntos más dudosos: View Transitions con el reproductor dentro de un iframe, rendimiento de WebGL de malla a 60 FPS en gama media, `decodeAudioData` de FLAC grandes, `navigator.connection`/batería.
- **Rendimiento real** de blur por línea y de animación por letra en el dispositivo del usuario: no medido.
- AMLL: no leí el scroll táctil ni las clases del `lyric-line.ts` completo; los valores son de las constantes y funciones citadas. La licencia de Beautiful Lyrics no la comprobé.
- Cider: no analizado más allá de localizar su vista de letras.

## Las 5 fuentes más útiles

1. Código de AMLL (clon local, repo `Steve-xmh/applemusic-like-lyrics`): `lyric-player/base/spring.ts`, `base/index.ts`, `dom/animation/*`, `bg-render/mesh-renderer/*`: https://github.com/Steve-xmh/applemusic-like-lyrics
2. Código de Beautiful Lyrics (`LyricsScroller.ts`, `SyllableVocals.ts`, `Shaders.ts`): https://github.com/surfbryce/beautiful-lyrics
3. Roon, ruta de señal (resumen de búsqueda): https://help.roonlabs.com/portal/en/kb/articles/faq-what-is-signal-path
4. MacRumors, AutoMix iOS 26 (resumen de búsqueda): https://www.macrumors.com/2025/06/12/ios-26-automix-apple-music/
5. Notas de Symfonium 12.3 / 13.7 (Smart Fades, EQ, letras; resumen de búsqueda): https://support.symfonium.app/t/version-12-3-0-released/7933 y https://support.symfonium.app/t/version-13-7-0-beta-3/11920
