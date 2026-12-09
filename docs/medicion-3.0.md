# Medición · Masterplan 2.0 frente a 3.0

Medido el 2026-12-07 sobre la rama `v3/contrato-instrucciones`, Claude Code 2.1.334.

## Evaluación con `claude plugin eval`

Comando: `claude plugin eval . --runs 1 --scaffold --trust-plugin --no-publish --max-cost-usd 4`
(dos casos de `evals/`, cada uno con el plugin y sin él). Costo total: 0,63 USD · 115 s.

| Caso | Con Masterplan 3.0 | Sin plugin | Qué mide |
|---|---|---|---|
| `brief-contrato` | 1/1 · 7 turnos · 36 s | 0/1 · 6 turnos · 27 s | La instrucción para otro agente trae las seis secciones, los criterios y `npm test` |
| `empezar-rapido` | 1/1 · 5 turnos · 28 s | 1/1 · 1 turno · 24 s | Arranque con una sola pregunta o supuestos declarados, sin código |

Lectura: el contrato de instrucciones es lo que el plugin agrega de verdad (sin él, el modelo no
estructura la instrucción). El arranque rápido ya lo hace bien el modelo solo en una corrida; el
plugin aporta lo que el grader no mide (contrato del proyecto, `PLAN.md`, módulos). Con 1 corrida
por brazo no hay significancia estadística: para comparar versiones usa `--runs 3` (por defecto) y
agrega casos.

## Medidas del plugin

| Medida | 2.0 | 3.0 |
|---|---|---|
| Comandos para aprender | 9 | 4 (el resto son opciones de `seguir` y `empezar`) |
| Plan de trabajo visible | fase 5 (tras diseñar y aprobar) | fase 2 (primera sesión), regenerado en cada fase y ola |
| Instrucciones a agentes revisadas por máquina | no | sí (hook `MP-INS-01` y `instruccion revisar`) |
| Final de ola comprobado por archivos | no | sí (meta de ola con hook Stop) |
| Límites entre módulos comprobados | no | sí (`modulo revisar` en CI) |
| Herramientas fuera de Claude Code | ninguna | Codex, Antigravity, Gemini CLI, Grok Build, Hermes (`exportar`) |
| Subcomandos del CLI | 14 | 20 |
| Skills (kits incluidos) | 12 | 16 |
| Pruebas automáticas | 57 | 69 |

## Pendiente de medir
- Tiempo de idea a esqueleto corriendo en un proyecto real (2.0 frente a 3.0), con
  `masterplan.mjs estado` (tiempos por fase). Requiere construir el mismo proyecto de ejemplo con
  ambas versiones.
- Casos de eval para `modulo revisar`, meta de ola y `exportar` dentro de una sesión.
