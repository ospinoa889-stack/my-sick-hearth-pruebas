# WORKLOG · My Sick Hearth Pruebas

## Objetivo (terminado =)
Repo de pruebas instalable junto a la app real, con las mejoras 1–8 del plan funcionando
y probadas en Chromium, más lo complicado que se pueda hacer. Lo imposible queda evaluado.

## Decisiones
- Mismo dominio que la app real → se comparten localStorage/IndexedDB (biblioteca, favoritos,
  historial). Todo lo nuevo usa claves `musica.v2.*`; las claves existentes no cambian de formato. (supuesto)
- Caché del service worker separada: prefijo `msh-pruebas-` (la app real usa `msh-app-`).
- Nombre "My Sick Hearth · Pruebas" / "MSH Pruebas"; franja amarilla en los íconos; etiqueta PRUEBAS en inicio.
- El reproductor se edita en `src/reproductor.html` y `tools/build.py` lo mete en `index.html`
  (verificado: con el reproductor sin cambios, el build devuelve index.html idéntico byte a byte).

## Paquetes
| Paquete | Rama | Estado |
|---|---|---|
| A · Audio: velocidad/tono, balance, compresor, EQ 10 bandas + presets | feat/audio | unido ✅ |
| B · Letras: tamaño, pantalla encendida, letra en bloqueo, palabra por palabra | feat/letras | unido ✅ |
| C · Resumen: 7/30 días/año, barras por día, géneros, calidad | feat/resumen | unido ✅ |
| Extra · Drive: revisa canciones nuevas al abrir (máx. cada 30 min) | main | hecho ✅ |

## Verificación
- 7 suites de pruebas pasan juntas (smoke, audio 32, resumen 49, letras 39, compactar, panel-scroll, drive-auto).
- Revisor independiente: "listo para subir". Arreglado su hallazgo (panel heredaba el scroll) con prueba que falla sin el arreglo.
- Sin verificar: celular real, pantalla de bloqueo de Android, revisión de Drive con una cuenta real.

## Evaluados (no se hacen ahora)
- Descargas desde Apple Music / Amazon / Spotify / SoundCloud: no (saltarse la protección anticopia; además imposible desde una página web).
- Traducción de letras: requiere un servicio externo con clave → pendiente de decidir.
- NAS / WebDAV: solo si hay servidor; choca con CORS desde una página web → pendiente.

## Fluidez del carrusel (dic 2026)
- Reproductor cerrado: no dibuja (0 cuadros, 0 WebGL) y la música sigue; desenfoques escondidos y reflejo sin
  `-webkit-box-reflect`: pasadas de GPU por cuadro al arrastrar 8 → 3 (equilibrado) y 12,8 → 3 (cinematográfico).
- Fotos de muestra (1080×1920): la cara de la tarjeta usa una copia recortada del tamaño en que se ve (720 px en el
  Redmi); el fondo sigue con la foto entera y se decodifica antes de llegar al centro. Carátulas preparadas ±6 (antes ±4).
- Bucle del carrusel: al cambiar la tarjeta del centro quedaban 2-3 carTick por cuadro y las partículas se dibujaban
  hasta 3 veces por cuadro en cinematográfico. Ahora 1 por cuadro (prueba en gpu.test.js que falla con el código anterior).
- Fondos de álbum: lienzo de 160 px con la forma de la pantalla (arte horneado o tonos + sombra SH) que estira el compositor.
  Cambiar de fondo ya no repinta una capa de pantalla completa: rasterizado al arrastrar 133 → 61 trozos (la mitad era el fondo).
  Ojo: la regla global `canvas{transition:opacity .9s}` (del corazón) no debe alcanzar a estos lienzos.
  Si el navegador pierde y recupera el contexto del lienzo (`contextrestored`), el fondo se vuelve a pintar.
- Medido contra 8961fe2 (antes de esta ronda), arrastre en Cinematográfico, Chromium sin GPU a 412×915 dpr 2.625:
  rasterizado 126-134 trozos / 90-106 ms → 61 / 19-30 ms; pasadas de dibujo 12.8 → 3.0 por cuadro (23 → 10 ms);
  carTick por cuadro 1.56 al arrastrar y 2.48 al frenar → 1.00.
- Verificado: 11 suites OK; gpu.test.js 25/25 (las pruebas nuevas fallan con el código anterior).
- Sin verificar: fluidez real en el Redmi Note 14 4G (aquí Chromium dibuja sin GPU).

## Remasterizado, ronda 1 (22 dic 2026)
Investigación de diseño en `docs/investigacion/diseno-pro.md` (Apple HIG, Material 3 en el código de Android, curvas de iOS de Ionic/Vaul,
Emil Kowalski, Rauno Freiberg) con las reglas que se aplicaron.
- Buscar y explorar: con el buscador vacío se ven Recientes (`msh.v2.busquedas`, se borran), Tus artistas y todas las tarjetas del
  inicio en cuadrícula (app primero, tus álbumes A–Z con letras guía); tocar una lleva el carrusel ahí. Portadas al entrar a la vista.
- Búsqueda tolerante a errores de dedo o dictado (1 letra, 2 si la palabra es larga) solo cuando nada coincide tal cual.
- Texto de búsqueda normalizado una vez por canción (WeakMap): con 4000 canciones a 4× más lento, teclear 150 → 80-100 ms.
- Filas de las listas con `content-visibility:auto`: 400 álbumes en «Tu música» se acomodan en 15 ms en vez de 67-149 ms (4×).
- Diseño: títulos de 300 a 500 (carrusel) y 650 (hoja); botones, pastillas y segmentos se hunden al tocar (160 ms, curva de salida);
  sin recuadro gris de Chrome al tocar en el reproductor.
- Audio: el margen del ecualizador se calcula con la curva sumada real (240 frecuencias). Con las 10 bandas a +12 la curva sube 18,4 dB
  y antes se compensaban 12 → el pico salía ~6 dB arriba. Ahora queda al nivel de la fuente; y con subidas en zonas distintas ya no
  se baja el doble de lo necesario.
- Verificado: 12 suites OK (nueva: buscar.test.js 18/18; audio 37).

## Remasterizado, ronda 2 (22 dic 2026)
- La hoja de un álbum muestra su portada (60 px) junto al título: la hoja tapa la tarjeta y antes no se veía de qué disco era.
- Explorar entra en cascada corta (24 ms entre tarjetas, solo en Cinematográfico y solo al abrir).
- Reproductor: el título largo se desliza despacio (Web Animations, 36 px/s, pausas de 2,4 y 1,6 s) en vez de cortarse con «…».
  Con «reducir movimiento» se corta como antes.
- Tu música: la música primero. Carpeta, Drive, copiar o pegar el reparto, la calidad e Instalar van plegados en «Fuentes y calidad».
  Se recuerda abierta mientras la app está abierta. Sale abierta si no hay música o hay un panel de reparto a medias.
  La primera fila pasó de 780 px a 544 px desde arriba (pantalla de 915).
- Pruebas: buscar.test.js 21 (cabecera con portada, Tu música plegada, sin música abierta), pulido.test.js 8 (título que se desliza).
  Las nuevas fallan contra las versiones anteriores (75025c8 y 7e54ac2). 13 suites OK.

## Remasterizado, ronda 3 (22 dic 2026)
- Barra de abajo (lo que suena): deslizar a la izquierda es la siguiente y a la derecha la anterior. La portada y el texto siguen al dedo
  y la nueva entra por el otro lado. Hacia arriba abre el reproductor. Umbral: 64 px o un golpe de más de 0,4 px/ms. El eje se decide
  tras 8 px. Si no hay otra canción, vuelve por donde se fue a los 750 ms. Tocar y los botones siguen igual: tras deslizar no cuenta
  como toque.
- Índice A–Z al costado de Tu música (Álbumes y Artistas, desde 30 filas). Se ve cuando las pestañas ya subieron. Al arrastrar salta a
  la primera fila de la letra, con burbuja y vibración. Ojo: `#rail` ya existía (la barrita de historias de arriba): el índice es `#azr`.
  Al saltar, las filas fuera de pantalla miden el tamaño estimado (content-visibility) y se ajustan unos cuadros después: `railFix`
  corrige durante 5 cuadros. Sin eso caía 4 filas tarde (lo detecta gestos.test.js). Filas de Tu música estimadas en 70 px (miden 70).
- El menú de los tres puntitos nace desde el botón (180 ms, 0,92 → 1).
- Pruebas: gestos.test.js con 16 comprobaciones. Fallan contra b2fe105, y la corrección del salto falla si se quita `railFix`.
- «Reproducir después» (botón redondo junto a Aleatorio en la hoja de un disco o una lista): mete el disco entero tras lo que suena,
  sin cortarlo. Usa `msh-enqueue` con varias canciones, que el reproductor ya aceptaba: si alguna ya estaba en la cola, la mueve y no
  la duplica. Si no suena nada, reproduce el disco. Va en gestos.test.js (18).
- Arranque a 4× más lento, comparado con 7e54ac2: los scripts cuestan lo mismo (±8 ms) y el parseo +21 ms. El primer dibujo sigue en
  ~1 s. Los `LayoutView::HitTest` de 189 ms de la traza son el primer acomodo de la página, una sola vez: después de arrancar,
  `elementFromPoint` tarda menos de 1 ms en cada pantalla.
- Paso entre canciones: entre canciones seguidas del mismo disco (n → n+1, o la última de un disco → la 1 del siguiente) y sin
  aleatorio, no hay fundido de salida. Queda uno mínimo, 0,12 s al salir y 40 ms al entrar, contra el chasquido. Es lo que hacen
  Poweramp y MusicBee: en discos en vivo o conceptuales el fundido de 1,1 s hundía la música en cada cambio. Sin número de pista o
  entre discos distintos, todo sigue igual. La app pasa ahora `n` y `dn` en la cola (libPlay y qMeta). Va en pulido.test.js (14):
  el reproductor está dentro de un marco, porque fuera de uno ignora los mensajes de la cola.
  gpu.test.js («Fundido largo» con el reproductor cerrado) usaba las canciones 1 y 2 del mismo disco falso, que ahora pasan sin
  fundido a propósito. Se cambió para que use dos discos distintos: así sigue probando lo que pretendía, que el fundido funcione con
  el reproductor cerrado. La prueba no se debilitó: el mínimo pedido sigue en < 0,2 y dio 0,00.
- Seguir escuchando: al abrir la app, si `musica.ultimo` (lo escribe el reproductor; aquí solo se lee, el formato no cambia) apunta a
  una canción de Tu música, la barra de abajo la muestra en pausa, con su avance y «Seguir escuchando · artista». Play la retoma desde
  su punto (lo hace `posStart` del reproductor), con su disco como cola. Tocar la barra o deslizarla hacia arriba, además, abre el
  reproductor. La X la esconde sin borrar lo guardado. Va en gestos.test.js (24), en una página «recién abierta».
  Se probó si la canción de prueba del reproductor precalentado «gastaba» la oportunidad de retomar (`posFirst`): no la gasta, porque
  con y sin cambio retoma en 28 s. El cambio se revirtió y el reproductor quedó igual.

## Ronda 7 (22 dic 2026): lo que pidió Ange tras probar el remasterizado
- **Seguir con parecidas**: al empezar la última canción de la cola (sin aleatorio ni repetir), el reproductor pide más (`msh-mas`) e inicio
  responde con `libRelated`: hasta 15 de Tu música, al final de la cola, marcadas `auto`. Se elige por: mismo género (el que el reproductor
  guardó en `musica.v2.escuchasInfo.s` al sonar; se comparan las 6 primeras letras de cada palabra), artistas juntos en tus listas, otros
  discos del mismo artista, artistas oídos los mismos días y ritmo y energía del Flow. Nada de lo que acaba de sonar ni de lo oído en 3 h;
  máximo 3 por artista y 2 por disco; sin dos seguidas del mismo artista. Al empezar la última de esas se piden otras (radio). Opción en el
  menú del reproductor: «Al terminar, seguir con parecidas» (`musica.v2.seguir`, encendida si no existe). `tests/parecidas.test.js` (17).
- **Plano / 3D**: botón al lado de la brújula (`#vistaGo`). `CAR.fm` va de 0 (3D) a 1 (plano) con un resorte sin rebote (~0,45 s) y
  `place()` mezcla las dos posiciones; en los extremos escribe exactamente las mismas transformaciones de antes. Se guarda en
  `musica.v2.carrusel`; sin elegir, sigue al nivel de efectos (Ligero = plano).
- **Brillo de la barra de abajo**: capa `.mgl` con un degradado de los colores de la portada (palOf; blanco y negro = plateado). Inicio lee
  `__nivel()` del reproductor (RMS en dB, -32..-8 dBFS -> 0..1) 12 veces por segundo, lo suaviza (sube 0,4 s, baja 1,3 s) y solo cambia la
  opacidad (0,08 a 0,46). Apagado en pausa, con la barra escondida, en segundo plano o con el panel de notificaciones. 0,36 ms por segundo
  con CPU ×4.
- **Sin saltos al abrir**: simulado en Chromium, una barra del sistema que aparece y se va en 0,35 s subía las portadas 30 px y las
  volvía a bajar. Ahora, si solo cambia el alto, se espera 0,5 s (`rzWait`) y si volvió al tamaño de antes no se reacomoda nada (carrusel,
  corazón, partículas). Si las barras se quedan, las portadas se deslizan a su centro nuevo (FLIP de 0,42 s). La pantalla completa en sí
  (la de Android o la de Chrome) no se toca: ver la nota en el informe.
- `tests/vista.test.js` (16): plano/3D, brillo, sin saltos. Con cada cambio quitado, sus comprobaciones fallan.

### Ronda 7b (22 dic 2026), tras las capturas de Ange
- **La ola de la barra** reemplaza al brillo («así no»; dibujó una onda abajo que corre de lado). Dos capas `<s>` dentro de `.mw`
  (no `<b>`: el título de la barra es su `<b>`, y la primera versión le escribía el título a la ola), cada una con una máscara SVG de ola
  difuminada (sin contorno, a pedido) y un degradado repetido de los colores de la portada; corren con WAAPI (`translateX` 390 px, 9 s y
  15 s). La música cambia `playbackRate` (0,45 a 1,6), el alto (`scaleY` 0,42 a 1,04) y la opacidad (0,36 a 0,72). Todo en la GPU.
  Pidió el paso del negro al color «más suave»: la máscara va de transparente arriba a casi opaca abajo (4 paradas), con difuminado
  de 7 y la ola ocupa el 82 % de abajo de la barra.
- **Pantalla completa tras el panel de notificaciones**: las capturas mostraron las barras del sistema a la vista y la de arriba blanca. El
  código daba por hecho que la había quitado el usuario (`off`) y no la volvía a pedir hasta salir y entrar. Ahora se pide al siguiente
  toque si Chrome la soltó o si las barras siguen a la vista (alto menor que el máximo visto con ese ancho), también en la app de pantalla
  completa de fábrica y desde el reproductor (`msh-tap`); con el teclado abierto no. Mientras se ven las barras se toca `theme-color`
  para que Chrome repinte la barra de arriba en negro (sin verificar en el celular).
- vista.test.js: 29 comprobaciones (pantalla completa simulada: modo de la app y API reemplazados por versiones que anotan).
  Mutaciones: sin que la música mueva la ola fallan 2; con el módulo viejo de pantalla completa (894ce11) fallan 5.
- parecidas.test.js: «una lista tuya acerca a Four Tet a HUNTR» falló una vez (1 vs 1) por el azar de `libRelated` (+0..0,35 al
  puntaje). Ahora esa comprobación fija `Math.random` en 0,5 en las dos corridas que compara (sin lista / con lista): 0 vs 4, estable
  en 3 de 3. No cambia lo que se exige, solo quita el ruido; las demás comprobaciones siguen con azar real.

## Ronda 8 (22 dic 2026): los Klean, animaciones limpias y «atrás»
- **Klean**: corrección medida (promedio de 4 mediciones de AutoEq por filtro), plateado por defecto, perilla «Bajos» 0–6 dB con
  preamplificador que evita saturar, comparación A/B. Claves nuevas `musica.v2.audifono` y `musica.v2.bajos`; la vieja no se toca.
- **La portada viaja** (`VIAJE:JS` en index.html): barra ↔ reproductor, canción tocada → reproductor, tarjeta ↔ cabecera de la hoja.
  Una sola capa `.fly` movida con transform; se puede interrumpir; las medidas se leen antes de cambiar clases (leerlas después
  bloqueaba ~70 ms al tocar, con CPU 4× más lenta). Con «reducir movimiento» no hay viaje.
- **Arrastrar hacia abajo** cierra el reproductor. Trampa: el iframe se mueve bajo el dedo, así que los gestos se miden con screenX/Y;
  con clientY el cierre rápido parecía un toque y pausaba.
- **«Atrás» de Android** (`ATRÁS`): cada capa abierta es una entrada del historial; cierra menú, panel, letra, reproductor y hoja.
- **Cambio de canción**: portada y textos se funden (antes quedaba un hueco de 250 ms); un golpe corto y rápido también cambia.
- **Canción que no se puede abrir** (borrada de Drive, sin permiso, sin internet, dañada): avisa y sigue con la próxima; con
  archivos dañados, máximo 5 saltos.
- **Camino del sonido** en Ecualizador: archivo → kHz de salida → corrección. El aparato conectado no se nombra: Chrome en Android no lo dice.
- Pruebas: 18 suites. Nueva `viaje.test.js` (27). En `audio.test.js` se pone audífono «ninguno» antes del bloque del ecualizador,
  porque ahora los Klean vienen puestos y ese bloque mide solo el ecualizador.
- Sin verificar: fluidez en el celular real, gesto «atrás» de Android con la app instalada, Drive con cuenta real.

## Ronda 9 (28 dic 2026): Google sin insistir, playlists, memoria, géneros y animaciones
- **Google** (c5dc08f): la ventana de la cuenta solo se abre con un toque tuyo; si no hay sesión, suena lo que esté guardado.
- **Playlists** (`src/inicio.js`): crear, renombrar, ordenar arrastrando, borrar, añadir desde ⋮. Mismo formato `reparto`, con campos nuevos:
  `ui` (creada en la app, puede estar vacía), `u` (añadida a mano, no la saca de otra lista), `xs` (quitada de esa lista).
- **Editar datos**: kv `edits` + portada `e|ruta`. El archivo no se toca; guarda en `o` lo original para poder volver.
- **Géneros y años**: se leen de ID3/FLAC/Ogg/M4A; `gyLlena` completa de a poco las canciones que ya estaban. Repetidas: kv `ocultas`.
- **Memoria**: `musica.v2.cola` (cola, canción y segundo). `migrar()` pasa favoritas, listas, escuchas, letras, volumen y ediciones cuando la
  carpeta cambia de nombre (por tamaño+fecha o tamaño+nombre, solo si la pareja es única); lo que falta queda en kv `faltan`.
  La copia lleva `extra`. Dos apps abiertas suman por diferencia (`COMUN.fusion`).
- **Volumen con pantalla apagada**: `E.lu0` usa lo ya medido (`pk` nuevo en `musica.rasgos`); lo nunca medido se analiza una vez a oscuras.
- **Animaciones** (`src/animar.js`): burbujas con física y luz del color de su portada, onda al tocar una canción, ceniza al quitar, portada que
  vuela a la playlist, luz viva en la cabecera (WebGL 72x54), chispa del corazón, números que ruedan. «Ligero» quita los lienzos; «reducir
  movimiento» lo quita todo.
- Fuera las canciones de muestra. Fotos a WebP: index.html de 3,9 a 2,2 MB. Módulo de letras único.
- `#home` pasó a `overflow:clip`: con `hidden`, un foco podía correr la pantalla entera hacia arriba.
- Pruebas: 21 suites. Nuevas `google` (18), `mejoras` (32), `memoria` (9, con carpeta real del navegador).
- No se hizo: reproducción sin pausa (gapless) ni escuchar Drive mientras baja. Sin verificar: celular real, Google real.

## Ronda 10 (2 ene 2027): pasa a la app real
- Perfil de audífono «Klean → Astral» (mediciones de Jaytiss en AutoEq), con prueba en `tests/klean.test.js`.
- `tools/publicar_real.py`: genera `index.html` y `sw.js` de la app real. Versión anterior de la real: commit 5a24f2e.
- Arreglado: al llegar una versión nueva la app fallaba (`nowPlaying is not defined`) y no se recargaba sola.
- `tests/resumen.test.js`: en enero, 30 días puede sumar más que «este año».

## Ronda 11 (2 ene 2027): más fluido y el toque del corazón
- Tocar el corazón abría por detrás la primera tarjeta (invisible, pero recibía el toque). Arreglado.
- Carrusel: la transición de la tarjeta se revisaba en cada cuadro y las fotos de muestra iban como texto enorme en el estilo. Cálculo de
  estilo en 4 golpes: 311 → 169 ms (hilo principal, sin frenar CPU); cuadros de más de 3 ms: 10 → 0.
- Abrir Tu música con 200 discos, CPU ×4: peor traba 213 → 77 ms. Las carátulas se preparan en ratos libres y no se rehacen todas.
- Con una hoja abierta el inicio queda quieto. El acercamiento lento de las fotos queda solo en cinematográfico.
- Reproductor: la barra escribe ~10 veces por segundo (antes una por cuadro); partículas y onda a 60 en pantallas de 120 Hz, salvo cinematográfico.
- Sin verificar: el Redmi real (aquí no hay GPU ni pantalla de 120 Hz).
