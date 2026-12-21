# fable-mode (versión mejorada)

Skill de disciplina de trabajo en 5 gates + routing de modelos + subagentes para Claude Code.

## Qué trae

```
fable-mode/
├── SKILL.md            ← los 5 gates, formato de reporte y checklist
├── model-routing.md    ← qué modelo hace cada etapa (precios revisados 2026-12-21)
├── README.md           ← este archivo
└── agents/             ← subagentes para Claude Code
    ├── fable-worker-opus.md
    ├── fable-worker-sonnet.md
    ├── fable-worker-haiku.md
    └── fable-verifier.md
```

## Instalar en Claude Code

Global (todos tus proyectos):

```bash
unzip fable-mode.skill -d ~/.claude/skills/
mkdir -p ~/.claude/agents
cp ~/.claude/skills/fable-mode/agents/*.md ~/.claude/agents/
```

Solo en un proyecto: lo mismo, pero con `.claude/skills/` y `.claude/agents/` dentro del
proyecto. En Windows, `~` es `C:\Users\<tu usuario>`.

Reinicia Claude Code y revisa con `/agents` que aparezcan los cuatro subagentes.

## Cómo usarla

- Escribe "modo fable" (o "fable mode") al inicio del pedido para activarla con subagentes.
- Sin esa frase se activa sola en tareas de varios pasos, pero corre inline (sin lanzar
  subagentes).
- Para pedir solo el plan: "modo fable, solo plan".

## Prueba rápida

```
modo fable: escribe apply_bulk_discount(quantity, unit_price) con 10% desde 50 unidades
y 15% desde 100, redondeo a 2 decimales, ValueError si quantity o unit_price son
negativos, y 4 tests con pytest. Córrelos y repórtame.
```

Deberías recibir el reporte con RESULTADO / VERIFICADO / SUPUESTOS / SIN VERIFICAR /
RIESGO RESIDUAL, con la salida real de pytest.

## Qué cambió respecto a la versión del video

- Paso 0 para no correr los gates en tareas triviales.
- Decisiones abiertas cerradas al inicio, y lo irreversible nunca se supone.
- Límites para no dar vueltas: 2 búsquedas inútiles, 3 ciclos de revisión, 2 replanes.
- Señal fuerte vs. débil en la verificación, y reproducir el bug antes de arreglarlo.
- Verificadores nunca en Haiku; si un trabajador falla se sube de nivel, no se reintenta igual.
- Tabla de modelos actualizada (Opus 5.5, Sonnet 5.5, Haiku 5.5) usando alias de Claude Code.
- Subagentes reales listos para instalar, con plantilla de brief.
- Se quitaron las referencias a archivos que no existen en tu equipo
  (`outputs/analisis-system-prompt-...`).

## Inspiración

Versiones públicas revisadas: jongouveia/fable-mode, mrtooher/fable-mode,
Sahir619/fable-method y el video de Nate Herk "Make Opus Think Like Fable".
