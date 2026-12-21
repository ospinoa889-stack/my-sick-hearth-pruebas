# Plan para la versión masterizada de My Sick Hearth (solo app de Pruebas)

Fecha: 21 dic 2026 · Celular objetivo: Redmi Note 14 4G (Helio G99, gráfica Mali-G57, AMOLED 120 Hz)
Tus gustos: tu estilo actual + toques de Android moderno + partículas de colores · animaciones **cinematográficas** · prioridad **Inicio/carrusel** y **Listas/biblioteca**.

## 1. Qué encontramos en tu app (auditoría con mediciones)

- **No se traba.** El carrusel y la hoja de canciones van a 60 fps aunque simulemos un celular 6 veces más lento. Lo "blando" no es lentitud: es **falta de pulido**.
- **Tu celular arranca siempre en "modo ligero".** La app detecta que es un celular y apaga todos los desenfoques y efectos de vidrio, así que los paneles se ven planos. El fondo desenfocado se puede hacer de otra forma, igual de lindo y sin costo (ver Fase 0).
- **Hay más de 9 curvas de animación distintas** y duraciones que no combinan. Por ejemplo, el fondo oscuro termina antes que la hoja. Nada se siente "de la misma familia".
- **Las animaciones no siguen tu dedo.** Si deslizas rápido o lento, el carrusel tarda lo mismo (0,55 s). No hay inercia ni rebote. Esa es la diferencia nº 1 con las apps "nativas".
- **Casi no vibra** al cambiar de álbum, tocar una canción, dar favorito ni pausar.
- **Arranque pesado.** La app pesa 3,75 MB y trae una librería de animación (GSAP, 72 KB) que no se usa. El primer "play" congela la pantalla unos 0,26 s en un celular como el tuyo.
- **Letra pequeña con poco contraste** (los números de pista) y botones pequeños (el selector de orden mide 34 px; lo cómodo es 44).

## 2. Lo que usan las mejores apps (y cómo lo llevamos a tu app)

Fuentes: código de Mornye, Namida, Gramophone, Auxio, Retro Music, Metrolist, AMLL (letras tipo Apple Music), Beautiful Lyrics, Feishin y Navidrome. Para Apple Music, Spotify, Plexamp, Roon, Tidal, Poweramp y Symfonium solo hay resúmenes de búsqueda: sus páginas oficiales no abren desde este entorno.

### Fase 0 · Base invisible que hace que todo se sienta "pro" (va primero, sí o sí)
| Qué | De dónde sale | Esfuerzo |
|---|---|---|
| Un solo "sistema de movimiento": resortes y 4 curvas para toda la app | Material 3 Expressive (Auxio, web de Mornye, que es MIT) | Bajo |
| Gestos que heredan la velocidad del dedo: inercia, rebote al final, "fling" | Namida (umbral 500 px/s), Auxio | Medio |
| Vibraciones cortas y con sentido (cambio de álbum, favorito, pausa, llegar al final) | Namida, Mornye | Bajo |
| Nivel de efectos: **Cinematográfico / Equilibrado / Ligero**, que baja solo si detecta tirones | Recomendación web + el sistema de "ligero" que ya tiene tu app | Bajo |
| Fondo desenfocado "horneado": se prepara 1 vez por canción (0,7 ms) en vez de desenfocar en vivo | Namida, Metrolist, Mornye | Bajo |
| Arranque más rápido: quitar GSAP sin uso y precalentar el reproductor mientras no haces nada | Auditoría | Bajo |

### Fase 1 · Inicio y carrusel (tu prioridad)
| Qué | De dónde sale | Esfuerzo |
|---|---|---|
| Carrusel con **profundidad**: la foto se mueve más lento que el texto (paralaje), y los álbumes vecinos se asoman más pequeños | Namida (paralaje 1.0/1.15), Retro (escala 0.30) | Medio |
| Títulos que entran con cascada letra por letra o palabra por palabra (sin desenfoque animado, que es caro) | Mornye Rewind (90 ms entre piezas) | Bajo |
| **Partículas de colores sacadas de la portada** de cada álbum, y transición de colores en 0,3 s | Gramophone (11 colores a la vez), AMLL (paleta) | Medio |
| La portada "vuela" del carrusel al reproductor (transición compartida) | Apple Music, View Transitions API (probado en Chrome) | Medio |
| Inicio con secciones: Seguir escuchando, Más escuchadas, Olvidadas, Recién agregadas | Namida, Metrolist, Spotify | Medio |

### Fase 2 · Listas y biblioteca (tu prioridad)
| Qué | De dónde sale | Esfuerzo |
|---|---|---|
| Cuadrícula de álbumes con portadas, vista de artistas y carpetas | Auxio, Gramophone, Retro | Medio |
| Página de álbum cinematográfica: portada grande, colores de la portada, cabecera que se encoge al deslizar | Apple Music, Feishin | Medio |
| Listas inteligentes automáticas (Más escuchadas, Recientes, Olvidadas, Hi-Res, Favoritas) desde tus estadísticas | Namida, Musicolet, Plexamp | Bajo-medio |
| Barra A–Z para saltar rápido, con vibración en cada letra | Auxio, Retro | Medio |
| Filas que entran en cascada (solo las visibles), estados vacíos y "esqueletos" de carga bonitos | Auxio, Feishin | Bajo |
| Búsqueda instantánea con resaltado de lo que coincide | Feishin, Namida | Medio |
| Arreglar contraste y tamaños de toque (todo ≥44 px) | Auditoría | Bajo |

### Fase 3 · Reproductor y letras premium
| Qué | De dónde sale | Esfuerzo |
|---|---|---|
| **Letras estilo Apple Music:** cada línea se mueve con resorte y cascada de 50 ms, desenfoque según la distancia a la línea activa, brillo que avanza palabra por palabra, palabras largas que crecen y brillan, y 3 puntos "respirando" en los instrumentales | AMLL, Beautiful Lyrics, Namida, Mornye | Medio-alto |
| Barra de progreso ondulada que se aplana al pausar | Gramophone, Auxio (Android 13) | Bajo |
| Barra con la forma de onda de la canción (se calcula 1 vez y se guarda) | Namida, Poweramp | Medio |
| Fondo fluido con los colores de la portada, con fundido de 1 s entre canciones | Apple Music, Plexamp UltraBlur, Metrolist | Medio |
| Botón play/pausa con transformación animada (si quieres controles visibles) | Mornye | Bajo |
| Insignia de calidad real (FLAC 24/48, Opus…) y panel "ruta de la señal" (archivo → EQ → limitador → volumen) | Tidal, Roon | Bajo-medio |

### Fase 4 · Audio premium
| Qué | De dónde sale | Esfuerzo |
|---|---|---|
| Fundido entre canciones (crossfade de potencia igual; probado sin bajón de volumen) | Plexamp Sweet Fades, Metrolist, Symfonium | Medio |
| Sin silencio entre canciones de un mismo álbum en vivo (gapless) | Auxio, Plexamp | Medio |
| Mostrar cuánto subió o bajó el volumen la normalización ("−3,2 dB") | Plexamp, Poweramp | Bajo |

### Fase 5 · Momentos "wow"
| Qué | De dónde sale | Esfuerzo |
|---|---|---|
| **Tu resumen en historias** (6 s por pantalla, mantener para pausar, números que cuentan solos) | Spotify Wrapped, Apple Replay, Mornye Rewind | Medio |

## 3. Lo que no haremos (o queda para después)
- AutoMix real con tempo igualado, como Apple Music: es difícil en web y queda para el final.
- Traducción de letras con IA y romanización: pesan mucho para una app de un solo archivo. Se evalúan aparte.
- Descargas desde Spotify, Apple Music, YouTube, etc.: no, porque implica saltarse protecciones anticopia.
- Copiar código de estas apps: casi todas son GPL o AGPL. Solo tomamos **ideas y números** y escribimos nuestro propio código. La web de Mornye es MIT: esa sí se puede reutilizar, dando crédito.

## 4. Cómo verifico cada fase
Pruebas automáticas en Chromium simulando tu celular: medición de fotogramas con CPU 4× y 6× más lenta, capturas antes y después, y las pruebas que ya existen (audio, letras, resumen). Cada fase va a la app de **Pruebas**. La app real no se toca hasta que tú lo digas.
Lo que no puedo medir desde aquí: la gráfica real de tu Redmi y los 120 Hz reales. Por eso existe el nivel de efectos con bajada automática.
