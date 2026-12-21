# Investigación: reproductores Android abiertos y lo que los hace sentir "masterizados"

Fecha de lectura: 2026-12-21. Clones superficiales (`--depth 1`) en `/tmp/claude-0/s/968885005565/scratchpad/inv-android/` (Namida, Gramophone, Auxio, Retro Music, Metrolist). Todo lo marcado **[V]** lo leí en código/README en esta sesión; **[I]** es inferencia mía (casi siempre la columna "¿PWA?", que sale de mi conocimiento de APIs web, no de las fuentes). Solo describo ideas con mis palabras; no hay código copiado (casi todo es GPL-3.0; Namida tiene licencia EULA, ver abajo).

## 1. Las apps (una línea cada una)

| App | Qué es | Estrellas* | Licencia | Link |
|---|---|---|---|---|
| Metrolist | Cliente tipo YouTube Music, Material 3 Expressive, ahora Kotlin Multiplatform (Android/iOS/desktop). Solo me interesa UI/letras/player | ~16.5k | GPL-3.0 | https://github.com/mostafaalagamy/Metrolist |
| Namida | Reproductor local+video en Flutter, muy personalizable (waveform, letras con efectos, listas inteligentes, stats) | ~7.2k | **EULA propia, no es open source** (permite leer/modificar para uso personal; no redistribuir) | https://github.com/namidaco/namida |
| InnerTune | Cliente YT Music Material 3 (origen de la familia). No leí su código | ~6.2k | GPL-3.0 | https://github.com/z-huang/InnerTune |
| OuterTune | Fork de InnerTune con música local; el README dice "no longer in active development". No leí su código | ~5.5k | GPL-3.0 | https://github.com/DD3Boh/OuterTune |
| Retro Music | Reproductor "Material You", 10+ temas de "now playing", carrusel, letras sincronizadas | ~5.4k | GPL-3.0 | https://github.com/RetroMusicPlayer/RetroMusicPlayer |
| Auxio | "Simple, rational": Media3, gapless, ReplayGain, Material 3 muy cuidado | ~4.6k | GPL-3.0 | https://github.com/OxygenCobalt/Auxio |
| Gramophone | "Sane": Media3 + Material estricto, seekbar ondulada, letras palabra por palabra | ~2.5k | GPL-3.0 | https://github.com/AkaneTan/Gramophone |

\*Estrellas leídas de la página de GitHub vía WebFetch (resumidas por un modelo pequeño, redondeadas). `api.github.com/repos/...` no estuvo disponible para estos repos.

Cerradas como referencia (Symfonium, Poweramp, Musicolet): **no pude consultarlas** (los dominios `symfonium.app` y `powerampapp.com` no resuelven en esta sesión). Solo las nombro; no afirmo nada de ellas. Un buscador devolvió artículos de listas (p. ej. https://beebom.com/best-music-players-android, https://f-droid.org/en/categories/local-media-player/) que **no abrí**; no los uso como fuente.

## 2. Tabla de hallazgos (ordenada por impacto en "sensación de app profesional")

Abreviaturas de fuente al final (sección 7). "PWA" = ¿se puede en una app web? Esfuerzo: B/M/A.

| # | Idea | App(s) y cómo lo hacen (concreto) | Fuente | ¿Se puede en PWA? [I] | Esf. |
|---|---|---|---|---|---|
| 1 | **Todo se mueve con física de resorte, no con duraciones fijas** | Auxio resuelve escala/traslación/elevación con resortes del tema Material 3 ("spatial" para posición/tamaño, "effects" para opacidad/color); los resortes son interrumpibles (si cancelas, parten de la velocidad actual). Metrolist usa resortes en el retorno del mini-player y en los desplazamientos de letras. Namida usa curvas con rebote. [V] | [A-anim], [A-styles], [M3-tokens], [M-mini] | Sí: simulador de resorte en JS (rAF) o `linear()` de CSS generado desde un resorte; Web Animations API para cancelar y reanudar | M |
| 2 | **Mini-reproductor → pantalla completa arrastrable con fling** | Namida: mide velocidad con VelocityTracker; vertical umbral 500 px/s, horizontal 1000 px/s; también decide por distancia mínima ("actuación"); ir a expandido usa `fastEaseInToSlowEaseOut`, volver a mini usa curva con rebote 300 ms; el snap dispara haptic. [V] | [N-mini] | Sí: Pointer Events + cálculo de velocidad + animar con resorte/WAAPI; `navigator.vibrate` donde exista | M |
| 3 | **Cross-fade entre barra y panel según el progreso del arrastre (no al final)** | Auxio: la barra mini se desvanece en la primera mitad del arrastre (1−min(2r,1)) y el panel completo aparece en la segunda (max(r−0.5,0)·2); un scrim y la elevación (translationZ) dependen del mismo ratio. Gramophone: previewPlayer.alpha = 1−offset, fullPlayer.alpha = offset. [V] | [A-main], [G-pbs] | Sí: una variable CSS `--p` (0..1) escrita por JS en cada frame y usada con `calc()`; sin saltos | B |
| 4 | **Esquinas de la hoja que se funden a 0 al llegar arriba** | Auxio: radio normal (16dp = `m3_shape_corners_large`) se reduce a 0 en el último 10 % del arrastre (y con el gesto atrás predictivo escala X); solo reasigna la forma si el valor cambió. [V] | [A-main], [A-dim] | Sí: `border-radius: calc(16px*(1-var(--edge)))` | B |
| 5 | **Letras: scroll con resorte + retraso escalonado por línea** | Metrolist: curva `cubic-bezier(0.41,0,0.12,0.99)` para el tramo de subida, cola amortiguada; ζ por defecto 0.78 (0.85 si las líneas están juntas, 0.73 si hay hueco); retraso por línea = 10 % de la duración, máx. 12 líneas (6 si es seek); técnica FLIP (mide posición antes/después y anima la diferencia). Gramophone: mismo concepto: 27.8 % ida, 72.2 % retorno, +10 % por línea. [V] | [M-scroll], [M-ret], [G-lyr] | Sí: FLIP con WAAPI (`element.animate`) y `transition-delay` por índice; es la mejora de letras con más impacto | M |
| 6 | **Letras con foco: escala y desenfoque continuos según distancia a la línea actual** | Namida: escala mínima 0.92, desenfoque sigma 0.2–1.2 según lejanía, "pop" de resorte +6 % con duración 520 ms al volverse actual; la línea actual reposa al 40 % de la altura del visor; opcional inclinación 3D (desactivada por defecto). Metrolist: línea inactiva con alpha 0.35 y desenfoque progresivo en bordes de hasta 8dp. [V] | [N-lrc], [N-enums], [M-lines], [M-view] | Parcial: `transform: scale` + `filter: blur()` por línea (caro; limitar a ±N líneas, `will-change`); máscara con `mask-image` para bordes | M |
| 7 | **Karaoke palabra por palabra con borde suave ("feather") y brillo** | Namida: barrido con borde difuminado de 20 px, resplandor del color de la portada (sigma 7), aumento de 2 % de la palabra cantada, brillo móvil en notas largas ≥1 s (periodo 1300 ms), color atenuado a alpha 0.25 las no cantadas, mezcla con color de portada 60 %. Gramophone: degradado de 20dp que avanza por palabra. [V] | [N-kar], [N-enums], [G-lyr], [G-dim] | Sí: `background-clip:text` + `linear-gradient` animado con variable CSS por palabra, o canvas; requiere LRC con tiempos por palabra (LRCLIB solo da por línea: ver sección 6) | M-A |
| 8 | **Seekbar ondulada ("squiggly") que se aplana al pausar** | Gramophone: onda de 27dp de longitud, amplitud 2.7dp, trazo 3.4dp, fase 8dp/s; al reproducir la amplitud crece en 800 ms con retraso 60 ms y curva (0.05,0.7,0.1,1); al pausar baja en 550 ms con (0,0,0,1). Auxio: 40dp / 3dp / 20dp/s y la amplitud se anima con SpringAnimation. [V] | [G-squig], [G-dim], [A-wavy], [A-dim] | Sí: canvas o SVG path regenerado con seno desplazado en rAF; reducir a línea recta con prefers-reduced-motion | B |
| 9 | **Colores dinámicos de la portada, transicionados juntos (300 ms)** | Gramophone: al cambiar de canción anima ~11 colores a la vez con `ofArgb` (superficie, primario, contenedor secundario, texto de letra, botones loop/shuffle/favorito…) en 300 ms; el texto de letra inactivo = primario con alpha 77/255 sobre el fondo; el resaltado alpha 200. Retro: cadena de swatches (dominante→vibrante→oscuro/claro→muted) aceptando el primero con contraste ≥2 contra el fondo. [V] | [G-full], [R-pal] | Sí: extraer paleta en canvas (k-means/quantize), interpolar variables CSS con `@property` registrado + `transition: --c 300ms` | M |
| 10 | **Fondo "líquido"/difuminado de la portada con crossfade largo** | Metrolist: la portada se baja a una textura de 128 px (con 48 px de borde), un shader mezcla portada anterior y nueva (crossfade 1000 ms) y rota lentamente con el tiempo de reproducción. Namida: fondo de letras con blur 60 y cambios de 800–1200 ms. Retro: fondo "Blur" con radio por defecto 25. [V] | [M-shader], [M-liquid], [N-lrc], [R-pref] | Sí: canvas pequeño (≈64–128 px) escalado con `filter: blur()` o WebGL; hacer crossfade de 2 capas; ya tienes Three.js | M |
| 11 | **Blur "horneado" una vez por portada, no por frame** | Namida: pre-desenfoca la portada a una imagen diminuta y reutiliza para halo y fondo (caché por imagen, límite de variantes); evita capas de blur fuera de pantalla cada frame. [V] | [N-blur] | Sí: dibujar a canvas 32–64 px una vez, guardar como bitmap/`ImageBitmap`, usar como `background` | B |
| 12 | **Swipe en el mini-player para cambiar canción con retorno de resorte** | Metrolist: umbral 80dp multiplicado por factor de sensibilidad configurable ((173−s)/100); al soltar, si pasa el umbral salta, y el contenido vuelve con resorte `MediumBouncy`/`StiffnessLow`; RTL invertido. [V] | [M-mini] | Sí: Pointer Events + resorte; exponer "sensibilidad" como ajuste | B-M |
| 13 | **Cambio de pista deslizando la portada grande con paralaje entre capas** | Namida: swipe horizontal en el reproductor expandido; parallax 1.0 para el texto y 1.15 para la imagen; el arrastre se "sobre-recorre" 1.25× para que un swipe completo llegue al tope antes de cruzar la pantalla; congela los índices prev/actual/siguiente durante la transición. Retro: ParallaxPagerTransformer mueve la imagen interna a 0.2× de la velocidad de la página. [V] | [N-mini], [R-tr] | Sí: 3 slides (prev/actual/next) con `translateX` y capas internas a distinta velocidad | M |
| 14 | **Carrusel de portadas (vecinas más chicas)** | Retro: escala = 1 − \|desplazamiento·0.30/ancho\| y traslado de hasta 180dp·tasa; padding lateral 40 o 100 según proporción de pantalla. Auxio: estilo carrusel M3 donde el hueco entre portadas crece solo en el primer/último 18 % del recorrido (función por tramos para que parezca una transformación continua), hueco máx. 8 % del ancho. [V] | [R-tr], [R-cover], [A-car] | Sí: `scroll-snap` + `scroll-timeline`/IntersectionObserver o JS que calcula escala por distancia al centro | M |
| 15 | **Imán en el seek (snap al inicio) con háptico y brillo** | Namida: si arrastras a menos del 5 % del inicio (1 % en desktop) la posición se pega a 0 con vibración fuerte y un halo (blur 12, spread 6, radio 12) cuya intensidad crece al acercarte (umbral visual 25 %). [V] | [N-seek] | Sí: lógica pura + `box-shadow` animado + `navigator.vibrate` (Android Chrome) | B |
| 16 | **Waveform real como seekbar, con efecto "gelatina"** | Namida: barras (alto mín. 3, máx. 64, ancho de barra 54 % del hueco), pintadas de una sola pasada en un CustomPainter (no widgets por barra); al hacer seek "pellizcan" las barras con efecto jelly que ensancha las barras cerca del borde reproducido; curva easeInOutQuart. [V] | [N-wave] | Sí: calcular picos con `decodeAudioData` o con tu AnalyserNode, dibujar en canvas; cachear picos por pista (IndexedDB) | M-A |
| 17 | **Háptica con intención (no en todo)** | Gramophone: CONTEXT_CLICK en botones de transporte/ajustes y LONG_PRESS en acciones mayores. Auxio: TEXT_HANDLE_MOVE en cada letra que cruza el fast-scroll. Metrolist: eventos háptico semánticos (toggle on/off), y "detents" en sliders que vibran al cruzar un paso. Namida: 5 niveles (verylight…veryhigh). [V] | [G-full], [A-fast], [M-haptic], [N-vib] | Parcial: `navigator.vibrate(10–20)` solo Android/Chrome; iOS no. Degradar con elegancia | B |
| 18 | **Fast-scroll con burbuja de letra y vibración por cambio** | Auxio: `FastScrollRecyclerView` con popup de texto autoajustado y vibración cuando cambia la letra. [V] | [A-fast] | Sí: barra A–Z lateral con Pointer Events + `position:sticky` + vibrate | M |
| 19 | **Portada con forma "galleta/flor" que rota mientras suena** | Gramophone: `TransformableImageView` recorta con un path de 370×370 y rota un ángulo con Choreographer; opción `cookie_cover`. Auxio ofrece lo contrario: opción de portadas sin bordes redondeados. [V] | [G-tiv], [G-full], [A-readme] | Sí: `clip-path: path()`/`border-radius:50%` + `@keyframes rotate`; vinilo girando es la misma idea | B |
| 20 | **Cambio de texto con fundido 300 ms (título/artista/duración)** | Gramophone: `setTextAnimation`: fade-out 300 ms → cambia texto → fade-in 300 ms; si cambia otra vez a mitad, solo actualiza el destino. [V] | [G-ext] | Sí: dos spans con `opacity` + transition; o View Transitions API para texto | B |
| 21 | **Transiciones entre pantallas con eje compartido / fade-through** | Auxio: MaterialFadeThrough para el contenedor principal y MaterialSharedAxis (eje Z) para entrar/salir de detalle y home. Retro: abrir = alpha 0→1 (50 ms, offset 35 ms) + escala 0.85→1 en 300 ms con desaceleración; duración estándar `ANIM_DURATION = 300 ms`. [V] | [A-detail], [R-anim], [R-ext] | Sí: View Transitions API (`document.startViewTransition`) con `scale(0.85)→1` + fade | M |
| 22 | **Crossfade de audio de potencia igual** | Metrolist: ganancias `cos(p·π/2)` saliente y `sin(p·π/2)` entrante (evita el bache de −3 dB de un fundido lineal). Namida: crossfade con duración configurable 100–10000 ms y disparo automático a N segundos del final. [V] | [M-xfade], [N-pbs] | Sí: dos `GainNode` con `setValueCurveAtTime` o `linearRamp` con curva equal-power; requiere dos `<audio>`/`AudioBufferSource` | M-A |
| 23 | **Gapless "automático"** | Auxio lo declara como característica por defecto; Gramophone lo enlaza a una opción de configuración (`setIsGaplessSupportRequired`). [V] | [A-readme], [G-svc] | Parcial: precargar siguiente pista en un 2.º elemento/`AudioBuffer` y programar con `AudioContext.currentTime`; MP3 con padding puede dejar hueco (inferido) | M-A |
| 24 | **ReplayGain completo con pre-amp** | Auxio: MP3/FLAC/OGG/OPUS/MP4, modos (pista/álbum/dinámico) y diálogo de pre-amp; Gramophone parsea etiquetas RVA2/RVAD/TXXX REPLAYGAIN_*. Metrolist: normalización por loudness con niveles. [V] | [A-rg], [G-rg], [M-xfade] | Sí: leer etiquetas (music-metadata-browser) → `GainNode`; si no hay etiqueta, medir RMS/LUFS aproximado | M |
| 25 | **Respetar "reducir animaciones" del sistema** | Auxio: si `ANIMATOR_DURATION_SCALE == 0` desactiva la onda del slider. Gramophone: preferencia `lyric_no_animation` pone duración de letras en 0 (por defecto 650). [V] | [A-wavy], [G-lyr] | Sí: `@media (prefers-reduced-motion)` + ajuste propio | B |
| 26 | **Estilos de animación de letras seleccionables** | Metrolist: Apple / Braccato / Expressive / Simple / None (y alias antiguos GLOW/SLIDE/FADE/KARAOKE). Namida: diálogo "lyrics animations" con presets y efectos por vista (línea simple, normal, expandida): focalScale, depthBlur, springPop, interludeDots, seekGlide, lineReveal, accentTint, glow, wordBump, shimmer, feather. Cada efecto documenta su costo en GPU. [V] | [M-style], [N-enums], [N-fx] | Sí: un objeto de ajustes + clases CSS; avisar el costo de blur | M |
| 27 | **Scroll de letras adaptado a la distancia** | Namida: salto corto <25 % del visor = 300 ms easeOut; saltos largos (seek) interpolan hasta 620 ms con `easeInOutCubicEmphasized`; tras scroll manual vuelve a seguir la letra a los 3 s. [V] | [N-lrc] | Sí: `scrollTo` animado con WAAPI/rAF y temporizador de 3 s | B |
| 28 | **Puntos de interludio y placeholders de letras** | Namida: `interludeDots` (tres puntos que se llenan hasta la siguiente línea). Metrolist: `IntervalIndicator`, `LyricsLoadingPlaceholder`, shimmer mientras traduce. [V] | [N-enums], [M-lyrdir] | Sí: 3 puntos con `background-size` animado; esqueleto de letras | B |
| 29 | **Anticipo temporal en letras (lead) y posición suavizada** | Metrolist: resalta ~190 ms antes (`HIGHLIGHT_LOOK_AHEAD_MS`), scroll con anticipo 350–500 ms, y suaviza la posición entre ticks del reproductor (LyricsSmoothPosition) para no ir a saltos. Namida: `visualDelayMS` ajustable por usuario. [V] | [M-ret], [M-smooth], [N-lrc] | Sí: interpolar con `performance.now()` entre `timeupdate` (que solo dispara ~4 Hz) y ajuste de offset | B |
| 30 | **Esqueletos de carga y estados vacíos coherentes** | Metrolist tiene `LoadingShimmer` (librería shimmer, se apaga con "animaciones off"), `HomeLoadingPlaceholder`, `CollectionLoadingPlaceholder`. [V] (no leí sus estados vacíos concretos: [I]) | [M-shim], [M-comp] | Sí: gradiente animado con `background-position` | B |
| 31 | **Tema negro puro (AMOLED) como transformación del esquema** | Metrolist: función `ColorScheme.pureBlack()` aplicada solo en oscuro y si el usuario lo activa. Retro: 3 temas base ("Clearly White, Kinda Dark, Just Black"). [V] | [M-theme], [R-readme] | Sí: variables CSS `--bg:#000` sobre superficies, conservando acentos | B |
| 32 | **Listas inteligentes con reglas** | Namida: reglas agrupadas con unión AND/OR, filtros de texto/número/fecha/booleano, orden encadenado, límite, ánimo (moods), fijar; usables también en búsqueda. Más: "Most Played" por rango, "Lost Memories" (pistas de esta época en años anteriores), generación de pistas parecidas por lo que escuchas junto a la actual. [V] | [N-sp], [N-readme] | Sí: todo local con IndexedDB (historial con fecha); "olvidadas" = última escucha > N días | M |
| 33 | **Historial con umbral de "escucha válida" y estadísticas** | Namida: segundos/porcentaje mínimo para contar una escucha; gráficos y página "Your Year". Metrolist: pantalla de estadísticas y "wrapped". [V] | [N-readme], [M-stats] | Sí: contar al pasar 30 s o 50 % (inferido como regla común); gráficos con canvas | M |
| 34 | **Ordenamiento muy completo y por entidad** | Gramophone: enum con título, artista, año, álbum, tamaño, fecha de añadido, de lanzamiento, de modificación, ruta, disco+pista, orden natural, cada uno asc/desc. Auxio: diálogos de orden distintos para canciones, álbumes, artistas, géneros y listas. Namida: "ordenar por casi cualquier propiedad". [V] | [G-sort], [A-sort], [N-readme] | Sí: `Intl.Collator` con `numeric:true` para orden natural | B-M |
| 35 | **Biblioteca por carpetas con exclusiones y deduplicación** | Namida: vista de carpetas, carpetas excluidas, evitar duplicados, tamaño/duración mínimos, separadores de artistas/géneros, extrae feat./ft. como artistas. Auxio: gestión de carpetas con SD, artistas unificados y artistas de álbum. [V] | [N-readme], [A-readme] | Parcial: File System Access API (Chrome) o ruta de Drive; separar artistas con regex configurable | M |
| 36 | **Búsqueda tolerante a errores y que incluye letras/ruta** | Namida: busca por título, artista, álbum, nombre de archivo, letras, "incluso con errores". [V solo el README] | [N-readme] | Sí: normalizar acentos + distancia Damerau-Levenshtein/trigramas en JS, índice precalculado | M |
| 37 | **Cola con arrastrar para reordenar y gestos de deslizar en filas** | Retro: ordenar playlist y cola arrastrando. Namida: "swipe actions" para pistas y gestos tocar/mantener sobre la portada; selección global entre pantallas. [V solo README] | [R-readme], [N-readme] | Sí: Pointer Events + FLIP al reordenar | M |
| 38 | **Portada animada y partículas que siguen el pico de audio; "party mode"** | Namida: miniatura animada y partículas que se mueven con el pico, y efecto de respiración en el borde del miniplayer con color estático o de portada. Tiene motores de efectos propios (ambientales, fondos, visualizadores). [V solo README + nombres de archivos de `ui/widgets/effects`] | [N-readme], [N-fx-dir] | Sí, y es tu ventaja (Three.js + AnalyserNode); limitar a 30–60 fps y pausar en segundo plano | M |
| 39 | **Progreso circular alrededor de la miniatura del mini-player** | Metrolist: trazo de 3dp alrededor de la portada de 48dp (contorno de la forma: círculo o rect. con esquina 6dp) que se rellena con el progreso; cubo de blur de portada de 24dp como fondo del mini-player, elevación 8dp, esquina 16dp o píldora completa. [V] | [M-mini] | Sí: SVG `stroke-dasharray` | B |
| 40 | **Hoja de portada con cross-fade progresivo mientras se arrastra** | Metrolist: `CrossfadeArtwork` mezcla portada actual y siguiente con alpha ligado al progreso del swipe (no a un temporizador), y un tween de 220 ms para el resto. [V] | [M-cross] | Sí: dos `<img>` con opacidad = progreso | B |
| 41 | **Temporizador de apagado (sleep timer) con "terminar la pista"** | Gramophone: diálogo de minutos + casilla "al terminar la canción" (`setTimer(duración, eos)`). Namida: por pistas o minutos y escenarios de pausa. [V] | [G-full], [N-readme] | Sí: `setTimeout` + fade-out de volumen de 2–3 s con GainNode | B |
| 42 | **Notificación/widgets/controles externos** | Auxio: widgets que se adaptan a su tamaño. Namida: letras en barra de estado, tiles, Android Auto. Retro: control en pantalla de bloqueo. [V solo README) | [A-readme], [N-readme], [R-readme] | Parcial: Media Session API (metadata, artwork 512 px, posición, acciones) cubre notificación y lock screen; widgets no existen en PWA | B (Media Session) |
| 43 | **Opciones de comportamiento "de usuario avanzado"** | Namida: repetir N veces, insertar después de lo último insertado, modo de reproducción al buscar (solo pista / resultados / álbum / artista). Auxio: pausar al repetir, rebobinar al volver, autoplay con auriculares. [V solo README / PlaybackSettings] | [N-readme], [A-readme] | Sí: ajustes persistidos | B |
| 44 | **Texto de letras grande, mucho aire y fin de lista largo** | Gramophone: letra 34sp, traducción 20sp/14sp, padding superior 36dp, inferior 640dp (permite que la última línea suba al centro), degradado de 20dp. Retro: 19sp/20sp, separación 16dp. [V] | [G-dim], [R-lrc] | Sí: `clamp()` en tipografía; `padding-bottom: 60vh` | B |
| 45 | **Editor de letras para sincronizar tú mismo** | Namida: página con línea de tiempo (lyrics_editor_page.*). Metrolist: `LyricsOffsetEditor`, `LyricsRetiming`. [V solo nombres de archivo] | [N-ed], [M-lyrdir] | Sí: tocar para marcar tiempos; guardar offset por pista | M |
| 46 | **Traducción/romanización de letras y compartir como imagen** | Metrolist: traducción con progreso/shimmer; `LyricsShareDialog` + `LyricsImageRenderer`. [V solo nombres de archivo + README] | [M-lyrdir], [M-readme] | Parcial: compartir imagen con canvas→`navigator.share({files})`; traducir requiere servicio externo | M |

Orden por impacto: las filas 1–11 son lo que más separa "app" de "página"; 12–31 afinan; 32–46 son funcionalidad de biblioteca/detalle.

## 3. Recetas de pulido (valores leídos en código)

| Valor | Dónde | Fuente |
|---|---|---|
| Resortes Material 3 **estándar**: rápido espacial k=1400 ζ=0.9; normal espacial k=700 ζ=0.9; lento espacial k=300 ζ=0.9; efectos (opacidad/color) k=3800/1600/800 con ζ=1 | tokens oficiales; Auxio usa justo los "standard" | [M3-tokens], [A-styles] |
| Resortes **expresivos**: rápido espacial k=800 ζ=0.6; normal k=380 ζ=0.8; lento k=200 ζ=0.8; efectos igual que estándar (ζ=1; k=3800/1600/800) | tokens oficiales | [M3-tokens] |
| Easings M3: estándar `cubic-bezier(0.2,0,0,1)`; énfasis desacelerado `(0.1,0.7,0.1,1)`; énfasis acelerado `(0.3,0,0.8,0.2)`; estándar acelerado `(0.3,0,1,1)`; estándar desacelerado `(0,0,0,1)`; legacy `(0.4,0,0.2,1)` | tokens oficiales | [M3-tokens] |
| Curva "énfasis" por tramos: `M0,0 C0.05,0 0.133,0.06 0.167,0.4 C0.208,0.82 0.25,1 1,1` (se puede aproximar en CSS con `linear()`) | tokens oficiales | [M3-tokens] |
| Squiggly: onda 27dp, amplitud 2.7dp, fase 8dp/s, trazo 3.4dp; aparece 800 ms (retraso 60 ms) `(0.05,0.7,0.1,1)`; desaparece 550 ms `(0,0,0,1)` | Gramophone | [G-squig], [G-dim] |
| Wavy slider Auxio: onda 40dp, amplitud 3dp, velocidad 20dp/s; fracción mínima visible 0.001; rampa de amplitud entre 0 y 3 % del progreso | Auxio | [A-dim], [A-wavy], [A-wav-xml] |
| Transición de colores por canción: 300 ms | Gramophone | [G-full] |
| Fade de texto: 300 ms salida + 300 ms entrada | Gramophone | [G-ext] |
| Letras Gramophone: duración 650 ms (0 si sin animación); escala de línea activa 0.97 (se aplica dividiendo); curvas (0.4,0.2,0,1) para escala/color y scroll; entrada retrasada (0.96,0.43,0.72,1); salida (0.17,0,−0.15,1) | Gramophone | [G-lyr] |
| Letras Metrolist: scroll `(0.41,0,0.12,0.99)`, forzado 500 ms, "Apple" 750 ms base (×0.65 con tope 350–500 ms), `ζ`=0.78 / 0.85 / 0.73, retraso por línea 10 %, FLIP 400 ms por defecto, blur progresivo máx. 8dp, línea inactiva alpha 0.35, aviso de seek >1000 ms adelante / >80 ms atrás | Metrolist | [M-scroll], [M-ret], [M-view], [M-lines] |
| Letras Namida: opacidad 500 ms; scroll 300 ms easeOut / hasta 620 ms easeInOutCubicEmphasized (umbral 25 % del visor); pop 520 ms con curva `1−e^(−5.2t)·cos(1.65πt)` y fuerza 6 %; escala mínima 0.92; blur sigma 0.2–1.2; línea actual al 40 % del visor; reveal de línea sin tiempos 800 ms easeOut; sweep 70 % de la duración; brillo periodo 1300 ms; glow sigma 7; plumas 20 px; scroll manual vuelve al seguimiento a los 3 s | Namida | [N-lrc], [N-kar], [N-enums] |
| Mini-player Namida: snap a mini 300 ms `Cubic(0.175,0.885,0.32,1.125)`; a expandido `fastEaseInToSlowEaseOut`; fling vertical 500 px/s, horizontal 1000 px/s; sobre-recorrido 1.25×; parallax 1.0 / 1.15; escala del panel clamp 0.7–1.0 | Namida | [N-mini] |
| Mini-player Metrolist: umbral swipe 80dp × (173−s)/100; retorno resorte MediumBouncy+StiffnessLow; esquina 16dp o píldora; elevación 8dp; blur de fondo 24dp; miniatura 48dp, trazo de progreso 3dp | Metrolist | [M-mini] |
| Retro: duración estándar 300 ms; apertura: fade 50 ms (offset 35 ms) + escala 0.85→1 en 300 ms; carrusel factor 0.30 y desplazamiento 180dp; parallax 0.2×; blur por defecto 25 (rango 0–25); letras 250 ms | Retro | [R-ext], [R-anim], [R-tr], [R-pref], [R-lrcdim] |
| Fundido de fondo Metrolist: 1000 ms; textura de portada 128 px (+48 px de borde) | Metrolist | [M-liquid], [M-shader] |
| Seek magnet Namida: umbral 5 % (1 % desktop); halo blur 12 / spread 6 / radio 12; umbral visual 25 % | Namida | [N-seek] |
| Waveform Namida: barra 54 % del paso, alto 3–64 | Namida | [N-wave] |
| Esquinas: grande 16dp, completa 128dp (Auxio); hueco de carrusel Auxio 8 % del ancho | Auxio | [A-dim], [A-car] |

Nota sobre traducción a web: dp ≈ px CSS; ζ y k de Android son los de `SpringForce` (masa 1). Para web usa `duración ≈ 2π/√k` como estimación inicial y ajusta a ojo [I].

## 4. Top 10 que recomiendo para tu PWA

1. **Sistema de movimiento único** (resorte + 3–4 curvas M3 en variables CSS): hace que todo lo demás se sienta de la misma familia.
2. **Mini → pantalla completa arrastrable con fling y cross-fade por progreso (`--p`)**: es el gesto que más "app" se siente.
3. **Letras con FLIP escalonado (ζ≈0.78) + escala/blur de foco + suavizado de posición**: lo más visible mientras escuchas.
4. **Transición de colores dinámicos de portada en 300 ms** (variables CSS con `@property`): da coherencia al instante.
5. **Fondo líquido de portada** (canvas pequeño + crossfade 1 s) que reutilice tu escena Three.js: tu diferencial frente a Android.
6. **Seekbar ondulada que se aplana al pausar** (+ imán al inicio con halo y vibración): detalle barato con mucho carácter.
7. **Swipe de portada con paralaje y sobre-recorrido 1.25×** (y swipe en mini con retorno de resorte).
8. **Respeto a `prefers-reduced-motion` + háptica sutil y semántica**: lo que distingue "pulido" de "decorado".
9. **Crossfade equal-power + ReplayGain + gapless con segundo canal de audio**: el audio también debe sentirse maestro.
10. **Esqueletos/estados vacíos + tema negro puro + Media Session completo**: cierra los bordes que hacen "blanda" a una app.

## 5. Separación verificado / inferido

- **Verificado [V]:** todos los números de las secciones 2–3 salen de archivos leídos (ver fuentes). Las columnas "App(s) y cómo lo hacen" de las filas 28–30, 37–38, 42–46 se apoyan en README o **nombres de archivos** (no leí el cuerpo del código): marcadas arriba.
- **Inferido [I]:** toda la columna "¿PWA?" y "Esfuerzo"; la estimación de resorte en web; que MP3 deja huecos sin gapless.

## 6. Lo que no pude verificar

- **Symfonium, Poweramp, Musicolet**: dominios no accesibles; sin datos.
- **InnerTune/OuterTune**: no clonados ni leídos; solo estrellas/estado desde la página de GitHub. Uso Metrolist como proxy de esa familia (su README lo describe como cliente tipo YT Music; no confirmé en esta sesión el linaje exacto de código).
- **Estrellas**: de WebFetch (resumen de página), no de la API.
- **Valor exacto de resortes en Gramophone/Metrolist** de las hojas de pantalla completa: Gramophone no usa resortes en lo leído (usa PathInterpolator); no revisé `FullBottomSheet.kt` completo (1600 líneas) ni la animación de expandir de Metrolist (`PlayerSheetContainer`).
- **Detalle de qué elementos usan la escala 0.8+0.2p y los tween 250/200 ms en Metrolist** (`Lines.kt:302`, `LyricsView.kt:252`): vi la línea, no el contexto completo; no los uso como receta.
- **LRCLIB y palabra por palabra**: no verifiqué en esta sesión si LRCLIB devuelve tiempos por palabra; si solo da línea, el karaoke "real" necesita otra fuente (Namida/Metrolist soportan TTML/LRC con tiempos de palabra según su README).
- **Material 3 sitio oficial** (`m3.material.io`) no accesible; usé los tokens del repositorio de Material Components (fuente primaria).
- **Rendimiento**: no medí nada; blur por línea y barrido con capas son caros en web (Namida advierte lo mismo en los comentarios de `LyricsEffect`).
- **Licencia Namida**: la página dice EULA; para tu caso (ideas, sin copiar código) no es problema, pero no reutilices nada de su código.

## 7. Fuentes (enlaces a archivos)

Base Gramophone `https://github.com/AkaneTan/Gramophone/blob/HEAD/app/src/main/`:
- [G-squig] java/org/akanework/gramophone/ui/components/SquigglyProgress.kt
- [G-full] java/org/akanework/gramophone/ui/components/FullBottomSheet.kt
- [G-pbs] java/org/akanework/gramophone/ui/components/PlayerBottomSheet.kt
- [G-lyr] java/org/akanework/gramophone/ui/components/NewLyricsView.kt
- [G-tiv] java/org/akanework/gramophone/ui/components/TransformableImageView.kt
- [G-dim] res/values/dimens.xml
- [G-ext] java/org/akanework/gramophone/logic/GramophoneExtensions.kt
- [G-sort] java/org/akanework/gramophone/ui/adapters/Sorter.kt
- [G-rg] java/org/akanework/gramophone/logic/utils/ReplayGainUtil.kt
- [G-svc] java/org/akanework/gramophone/logic/GramophonePlaybackService.kt

Base Auxio `https://github.com/OxygenCobalt/Auxio/blob/HEAD/app/src/main/`:
- [A-wavy] java/com/google/android/material/slider/WavySlider.kt
- [A-main] java/org/oxycblt/auxio/MainFragment.kt
- [A-anim] java/org/oxycblt/auxio/ui/Animations.kt
- [A-car] java/org/oxycblt/auxio/playback/ui/swiper/CarouselTransformer.kt
- [A-fast] java/org/oxycblt/auxio/list/recycler/FastScrollRecyclerView.kt
- [A-detail] java/org/oxycblt/auxio/detail/DetailFragment.kt
- [A-dim] res/values/dimens.xml · [A-styles] res/values/styles_core.xml · [A-wav-xml] res/layout/view_seek_bar.xml
- [A-rg] java/org/oxycblt/auxio/playback/replaygain/ · [A-sort] java/org/oxycblt/auxio/home/sort/
- [A-readme] https://github.com/OxygenCobalt/Auxio/blob/HEAD/README.md

Base Retro `https://github.com/RetroMusicPlayer/RetroMusicPlayer/blob/HEAD/app/src/main/`:
- [R-tr] java/code/name/monkey/retromusic/transform/ (CarousalPagerTransformer.kt, ParallaxPagerTransformer.kt)
- [R-cover] java/code/name/monkey/retromusic/fragments/player/PlayerAlbumCoverFragment.kt
- [R-pal] java/code/name/monkey/retromusic/extensions/PaletteExtensions.kt
- [R-ext] java/code/name/monkey/retromusic/extensions/ViewExtensions.kt
- [R-anim] res/anim/retro_fragment_open_enter.xml · [R-lrcdim] res/values/lrc_dimens.xml
- [R-pref] java/code/name/monkey/retromusic/util/PreferenceUtil.kt · [R-lrc] java/code/name/monkey/retromusic/lyrics/CoverLrcView.kt
- [R-readme] https://github.com/RetroMusicPlayer/RetroMusicPlayer/blob/HEAD/README.md

Base Metrolist `https://github.com/mostafaalagamy/Metrolist/blob/HEAD/shared/src/commonMain/kotlin/com/metrolist/shared/`:
- [M-scroll] ui/components/lyrics/LyricsScrollAnimation.kt · [M-ret] ui/components/lyrics/LyricsRetiming.kt
- [M-view] ui/components/lyrics/LyricsView.kt · [M-lines] ui/components/lyrics/Lines.kt
- [M-smooth] ui/components/lyrics/LyricsSmoothPosition.kt · [M-style] ui/components/lyrics/words/LyricsAnimationStyle.kt
- [M-lyrdir] ui/components/lyrics/ (directorio: IntervalIndicator, LyricsLoadingPlaceholder, LyricsOffsetEditor, LyricsShareDialog…)
- [M-mini] ui/components/MiniPlayer.kt · [M-cross] ui/components/CrossfadeArtwork.kt
- [M-liquid] ui/components/LiquidBackground.kt · [M-shader] ui/components/ArtworkBackgroundShader.kt
- [M-shim] ui/components/LoadingShimmer.kt · [M-comp] ui/components/ (HomeLoadingPlaceholder.kt, CollectionLoadingPlaceholder.kt)
- [M-haptic] ui/haptics/HapticFeedback.kt, ui/haptics/SliderDetents.kt · [M-theme] ui/theme/CommonTheme.kt
- [M-xfade] playback/Crossfade.kt · [M-stats] ui/screens/StatisticsScreen.kt
- [M-readme] https://github.com/mostafaalagamy/Metrolist/blob/HEAD/README.md

Base Namida `https://github.com/namidaco/namida/blob/HEAD/lib/`:
- [N-mini] controller/miniplayer_controller.dart · [N-lrc] packages/lyrics_lrc_parsed_view.dart
- [N-kar] ui/widgets/lyrics_karaoke_text.dart · [N-enums] core/enums.dart (enum LyricsEffect)
- [N-fx] ui/widgets/settings/extra_settings.lyrics_effects.dart · [N-fx-dir] ui/widgets/effects/
- [N-seek] ui/widgets/seek_magnet.dart · [N-wave] ui/widgets/waveform.dart · [N-blur] ui/widgets/baked_blur.dart
- [N-sp] controller/smart_playlists/smart_playlist.dart · [N-vib] controller/vibrator_controller.dart
- [N-pbs] ui/widgets/settings/playback_settings.dart · [N-ed] ui/pages/lyrics_editor_page.dart
- [N-readme] https://github.com/namidaco/namida/blob/HEAD/README.md

Material:
- [M3-tokens] https://github.com/material-components/material-components-android/blob/HEAD/lib/java/com/google/android/material/motion/res/values/tokens.xml

### Las 5 fuentes más útiles
1. [M3-tokens] — resortes y curvas oficiales listos para convertir a CSS.
2. [M-scroll] + [M-ret] (Metrolist) — receta completa de letras con resorte/FLIP/escalonado.
3. [N-lrc] + [N-enums] (Namida) — efectos de letras con valores y costo de cada uno.
4. [N-mini] (Namida) — física del mini-player (umbrales de fling, curvas, parallax).
5. [G-squig] + [G-dim] + [G-lyr] (Gramophone) — onda de seekbar y anim de letras con números exactos.
