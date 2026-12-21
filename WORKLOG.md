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
