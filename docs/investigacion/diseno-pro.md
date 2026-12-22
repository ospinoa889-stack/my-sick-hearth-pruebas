# Cómo diseñan los mejores: reglas de diseño y movimiento aplicadas a MSH Pruebas

Fecha: 22 dic 2026. Complementa `premium.md`, `android.md`, `web.md` y `mornye.md`, que estudian reproductores.
Este documento se enfoca en el oficio: qué dicen Apple, Google y diseñadores reconocidos sobre diseño, animación y gestos.
También dice qué se aplicó en la app.

## Fuentes y qué tan confiables son

| Fuente | Qué es | Cómo la leí |
|---|---|---|
| Apple Human Interface Guidelines: Motion, Typography, Searching, Lists | Guía oficial de Apple | Texto de Apple copiado en el paquete npm `apple-hig-mcp` 1.1.3 (carpeta `content/`). developer.apple.com no abre desde aquí. |
| Material 3: `MotionScheme.kt`, `StandardMotionTokens.kt`, `ExpressiveMotionTokens.kt` | Código oficial de Jetpack Compose (androidx, en GitHub) | Leído directamente. Es la fuente de verdad de los resortes de Android. |
| Ionic `ios.transition.ts` y Vaul (`constants.ts`, `style.css`) | Librerías MIT que imitan las transiciones de iOS | Leído directamente en GitHub. |
| Emil Kowalski, `skills/review-animations/STANDARDS.md` | Diseñador de Vercel y Linear, autor de Sonner y Vaul | Leído directamente en su repositorio. Su blog (emilkowal.ski) lo dice igual. |
| Rauno Freiberg, «Invisible Details of Interaction Design» | Diseñador de Vercel | Solo un resumen del buscador; la página no abre desde aquí. |

## Las reglas (y de dónde salen)

### Movimiento
1. **Que tenga un propósito.** Apple pide no animar por animar, y pide evitar animaciones en lo que se usa muchas veces al día.
   Emil lo pone en una tabla: lo que se usa decenas de veces al día casi no se anima; lo que pasa de vez en cuando lleva una animación normal; lo raro puede lucirse.
2. **Breve y precisa.** Apple dice que la respuesta breve y precisa se siente liviana y comunica mejor.
   Emil da números: un botón responde en 100–160 ms, un menú en 150–250 ms, una hoja o un diálogo en 200–500 ms.
3. **Se puede interrumpir.** Apple pide no hacer esperar a que termine una animación («let people cancel motion»).
   Rauno pone el ejemplo de pasar la página de un libro: el gesto se puede cortar o devolver en cualquier momento.
   Emil explica el caso técnico: las transiciones CSS se redirigen a mitad de camino y los keyframes vuelven a empezar.
4. **Física real.** Apple: el movimiento debe seguir el gesto (si algo bajó desde arriba, se cierra hacia arriba, no de lado).
   Rauno: al soltar se conserva la velocidad del dedo.
   Emil: para cerrar una hoja no hace falta cruzar una distancia, basta un golpe rápido (velocidad mayor que unos 0,11 px/ms). Al pasarse del borde, la resistencia crece.
5. **Curvas.**
   - Hojas tipo iOS: `cubic-bezier(.32,.72,0,1)`. Ionic la usa en 540 ms y Vaul en 500 ms.
   - Emil recomienda salida fuerte `cubic-bezier(.23,1,.32,1)` para lo que entra o sale, y nunca `ease-in` en la interfaz.
6. **Resortes de Material 3**, leídos en el código de Android. El amortiguamiento de los efectos es siempre 1, sin rebote.

   | Esquema | Espacial rápido | Espacial normal | Espacial lento | Efectos (rápido / normal / lento) |
   |---|---|---|---|---|
   | Estándar | 0,9 / 1400 | 0,9 / 700 | 0,9 / 300 | rigidez 3800 / 1600 / 800 |
   | Expresivo | 0,6 / 800 | 0,8 / 380 | 0,8 / 200 | igual |

   Las cifras espaciales son amortiguamiento / rigidez.
7. **Presión física.** Lo que se aprieta se hunde un poco (escala 0,95–0,98). Nunca algo aparece desde escala 0: se parte de 0,9–0,97 con opacidad 0.
8. **Cascadas cortas.** Entre elementos de un grupo van 30–80 ms. Una cascada nunca bloquea el uso.
9. **Accesibilidad.** Con «reducir movimiento» activado, hay menos movimiento, pero sí se conservan los fundidos que ayudan a entender (Emil). Apple pide no usar el movimiento como única forma de avisar algo.

### Texto y orden
10. **Pesos legibles.** Apple: evitar Ultralight, Thin y Light, sobre todo en texto chico; preferir Regular, Medium, Semibold o Bold.
    En iOS, el texto normal mide 17 pt y el mínimo 11 pt.
11. **Jerarquía con peso, tamaño y color**, no con muchas fuentes distintas (Apple, Typography).

### Encontrar cosas
12. **Un solo lugar para buscar todo**, y que la búsqueda sea una acción principal si importa (Apple, Searching).
13. **Personalizar el buscador**: búsquedas recientes, sugerencias, completar y corregir lo que se escribió (Apple, Searching).

## Qué se aplicó en esta ronda

| Regla | Cambio en la app |
|---|---|
| 12, 13 | Con el buscador vacío ya no hay un texto suelto. Se ve: **Recientes** (se pueden borrar), **Tus artistas** (atajos) y **todas las tarjetas del inicio** en cuadrícula, primero las de la app y luego tus álbumes de la A a la Z con letras guía. Tocar una portada lleva el carrusel ahí. |
| 13 | **Corrige errores**: si nada coincide tal cual, busca palabras a 1 letra de distancia, o 2 si la palabra es larga («nirbana» → Nirvana, «fuego lnto» → Fuego Lento). Los resultados van bajo «Parecidas a…». |
| 10 | Títulos del carrusel de 300 a 500, y título de la hoja de 300 a 650, con letras un poco más juntas. |
| 7, 2 | Botones de arriba, pastillas, segmentos y «Ver canciones» se hunden al tocarlos (0,88–0,96, 160 ms, curva de salida). Las filas de las listas no se mueven, solo se iluminan, porque se tocan muchas veces (regla 1). |
| 1 | En el reproductor se quitó el recuadro gris que Chrome pone al tocar: cada botón ya tiene su propio estado al presionarlo. |
| 9 | Todo lo nuevo respeta «reducir movimiento». |

Lo que ya cumplía la app y se dejó igual:
- Resortes M3 en `--m-spring`, `--m-fast` y `--m-slow`.
- Hoja que se cierra con un golpe usando la velocidad del dedo.
- Carrusel con inercia.
- Botones de 44 px.
- `:focus-visible`.

## Pendiente, con la regla que lo pide
- Animar la llegada de la cuadrícula de Explorar en cascada corta (30–50 ms), solo en el nivel Cinematográfico (reglas 8 y 1).
- La portada que «vuela» de la cuadrícula al carrusel (View Transitions), como en Apple Music (regla 4).
- Medir en el Redmi real: aquí Chromium dibuja sin tarjeta gráfica.
