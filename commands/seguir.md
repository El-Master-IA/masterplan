---
description: "Retoma el proyecto y hace lo que toca: ejecuta la fase actual, o con una opción muestra el estado, lanza la ola, cierra con relevo o activa el piloto automático"
argument-hint: "[estado | ola [n] | relevo [nota] | auto activar|desactivar | plano | versiones [--aplicar] | nota para esta sesión]"
---

Carga la skill `masterplan` y sigue sus reglas en todo el turno.

Argumentos: $ARGUMENTS

## Opciones
Si el primer argumento es una de estas palabras, lee completo el archivo y ejecútalo con el resto
de los argumentos; no hagas nada más de este comando:

| Opción | Qué hace | Archivo |
|---|---|---|
| `estado` | Solo informa: fase, tareas por módulo, puertas, sesiones | `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/estado.md` |
| `ola [n] [--max N]` | Lanza la ola en paralelo, una sesión o un workflow por tarea | `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/ola.md` |
| `relevo [nota]` | Cierra el tramo u ola y deja la sesión siguiente lista | `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/relevo.md` |
| `auto activar\|desactivar\|estado` | Piloto automático, sesión tras sesión | `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/auto.md` |
| `plano` | Entrega o regenera el plano autosuficiente para construir en cualquier IA | `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/plano.md` |
| `versiones [--aplicar]` | Vuelve a consultar las versiones del plano y dice qué cambió y qué rompe | `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/versiones.md` |

## Sin opción: seguir con la fase actual
1. Si no existe `masterplan/proyecto.json`, dilo en una línea y propone `/masterplan:empezar`.
2. Corre `node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" estado`. Si sale distinto de 0,
   muestra el error y no avances.
3. Lee en este orden y nada más: `masterplan/proyecto.json`, `masterplan/PLAN.md` (si existe) y el
   relevo más reciente de `masterplan/relevos/` (empieza por su sección "qué leer primero").
4. Buzón y registro:
   - Mod activo (ves `mcp__masterplan__registrar` y `mcp__masterplan__buzon`): llama
     `mcp__masterplan__registrar` con `{fase}` (y `ola` si la fase es 6) y luego
     `mcp__masterplan__buzon`.
   - Sin mod: `node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" buzon leer`.
5. Resume en 3 líneas: fase, qué quedó hecho, qué sigue. Si la fase es 6, indica la ola, el módulo
   y la próxima tarea `pendiente` con sus dependencias en `hecha`.
6. Lee completo `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/fases/<n>-<fase>.md` de la fase actual y
   ejecútala en esta sesión.
7. Fase 6 con 2 o más tareas libres en la misma ola: propón `/masterplan:seguir ola` (en paralelo)
   en lugar de construirlas una por una en esta conversación, y ofrece la meta de la ola lista para
   pegar (`masterplan.mjs goal <n>`).
