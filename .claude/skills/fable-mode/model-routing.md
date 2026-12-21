# model-routing: a qué modelo delega el orquestador

Complementa `SKILL.md`. Un orquestador que aplica los 5 gates puede, dentro del Gate 1,
dividir la tarea en etapas y decidir **con qué modelo resolver cada una**, en vez de correr
todo con el modelo más caro.

Regla de fondo: **usar el modelo más barato que alcance la calidad necesaria para ESA
etapa**, no para la tarea completa. Y una segunda regla igual de importante: **un trabajador
barato que hay que rehacer sale más caro que haber empezado en el nivel correcto.**

---

## Tabla de modelos

Precios estándar de la API en USD por millón de tokens (entrada / salida), sin caché ni
batch. Revisados el 2026-12-21 con fuentes públicas que citan la página oficial de precios:
https://platform.claude.com/docs/en/about-claude/pricing
⚠ Los precios cambian: vuelve a revisar esa página antes de tomar decisiones de costo.

| Modelo | Alias en Claude Code | ID de API | Entrada | Salida | Rol en el routing |
|---|---|---|---|---|---|
| Claude Opus 5.5 | `opus` | `claude-opus-5-5` | $4 | $20 | Juicio, arquitectura, diagnóstico difícil, verificación final |
| Claude Sonnet 5.5 | `sonnet` | `claude-sonnet-5-5` | $2 | $10 | Producción estándar: código con patrón claro, redacción, refactor. Piso para verificadores |
| Claude Haiku 5.5 | `haiku` | `claude-haiku-5-5` | $0.10 (≤100k tokens de prompt) / $0.50 (>100k) | $0.50 / $2.50 | Mecánico y acotado: extraer, formatear, clasificar, resumir corto |
| Claude Fable 5.2 | (si tu plan lo tiene) | `claude-fable-5-2` | ⚠ por confirmar en la página oficial | ⚠ | No se usa por defecto. Solo si el usuario lo pide para el juicio más difícil |

Guía rápida de nivel (estimación propia para ordenar el criterio, no un benchmark oficial):

| Modelo | Costo (10 = más barato) | Razonamiento | Criterio / creatividad |
|---|---|---|---|
| Opus 5.5 | 4/10 | 10/10 | 9/10 |
| Sonnet 5.5 | 7/10 | 8/10 | 7/10 |
| Haiku 5.5 | 10/10 | 5/10 | 4/10 |

**Nota sobre versiones:** usa siempre el modelo vigente real. Si una fuente (un video, otro
prompt, una skill vieja) nombra modelos anteriores como `claude-sonnet-4-6` o `claude-sonnet-5`,
es una foto de otro momento: no contradice esta tabla, solo está desactualizada.

En Claude Code conviene usar los **alias** (`opus`, `sonnet`, `haiku`) en los subagentes:
siempre apuntan a la versión vigente y no se desactualizan como un ID fijo.

---

## Regla de delegación (se evalúa por etapa, no por tarea completa)

1. **¿La etapa necesita razonamiento largo, ambigüedad real o criterio?** (arquitectura,
   diagnóstico difícil, decisión con trade-offs, sintetizar fuentes contradictorias)
   → **Opus**.
2. **¿Es producción estándar con contexto claro?** (escribir código siguiendo un patrón ya
   definido, redactar con una guía de estilo fijada, refactor mecánico, tests a partir de
   una especificación) → **Sonnet**.
3. **¿Es acotada, de bajo riesgo, con criterio de éxito objetivo y verificable al
   instante?** (extraer un dato, aplicar un formato fijo, clasificar, renombrar, resumir
   algo corto) → **Haiku**.
4. **En la duda entre dos niveles, el más alto.** Si no sabes qué modelo eres tú mismo,
   asume Sonnet.

## Reglas duras

- **El orquestador SIEMPRE verifica (Gate 4) antes de aceptar** lo que devuelve un
  trabajador. Nunca da por buena una respuesta delegada sin chequearla.
- **Los verificadores y revisores son Sonnet como mínimo, nunca Haiku.** El que revisa
  tiene que ser al menos tan capaz como el error que busca.
- **Delegar solo si verificar es barato.** La ganancia de Haiku es real solo si el chequeo
  es mecánico (comparar con un criterio objetivo, correr un test). Si verificar cuesta lo
  mismo que hacer la etapa en Opus, no se delega.
- **Si un trabajador falla, se escala de nivel, no se reintenta igual:**
  Haiku → Sonnet → Opus → usuario.
- **Delegación de un solo nivel.** Los subagentes no lanzan otros subagentes; todo el
  reparto se planea desde el hilo principal.
- **Esperar cada resultado** antes de construir encima. Si un subagente falla o el sistema
  no permite lanzarlo, hacer esa parte inline y decirlo en el reporte.
- Lanzar subagentes requiere que el usuario lo haya pedido (por ejemplo, "modo fable" o
  "usa subagentes"). Frases como "sé minucioso" no autorizan a lanzar agentes: ahí el
  proceso corre inline.

## Cuándo NO delegar

- La etapa exige sintetizar información contradictoria o tomar una decisión irreversible
  (qué arquitectura elegir, qué texto sale publicado).
- El costo de una alucinación en esa etapa es alto y no hay forma barata de verificarla.
- La etapa es la ÚNICA parte de la tarea: no hay nada que dividir, así que delegar no
  ahorra nada y suma latencia de coordinación.
- La tarea es trivial: hacerla directo.

## Cómo escribir el encargo (brief) para un subagente

Cada encargo debe llevar, en este orden:

```
TAREA: <qué hacer, en 1-2 frases>
CONTEXTO: <archivos, decisiones ya tomadas, restricciones; solo lo necesario>
SALIDA ESPERADA: <forma exacta: archivo, tabla, JSON, diff>
DÓNDE GUARDAR: <ruta>
CRITERIO DE ÉXITO: <cómo se va a verificar; el subagente debe correrlo y mostrarlo>
NO HACER: <límites: no tocar X, no instalar paquetes, no desplegar>
```

Para el **verificador**: pasarle solo el pedido original y el resultado, nunca el
razonamiento del que lo hizo. Así no hereda los mismos sesgos.

## Ejemplo de reparto

Tarea: "Agregar exportación a CSV al módulo de reportes, con tests."

| Etapa | Modelo | Verificación |
|---|---|---|
| 1. Leer el módulo y decidir dónde va la función y qué formato usar | Opus (orquestador) | Decisiones escritas, `(supuesto)` marcado |
| 2. Escribir la función siguiendo el patrón existente | Sonnet | Lint + build |
| 3. Generar 6 casos de prueba con datos de ejemplo | Haiku | El orquestador revisa que cubran vacío, unicode y comas |
| 4. Escribir y correr los tests | Sonnet | `pytest` pasa y se muestra un caso de error |
| 5. Revisión en frío | verificador (Sonnet/Opus) | Lista de errores o "ninguno encontrado" |
| 6. Reporte final | Opus (orquestador) | Formato de reporte de `SKILL.md` |
