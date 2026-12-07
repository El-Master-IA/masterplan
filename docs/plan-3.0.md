# Plan de trabajo · Masterplan 3.0

Actualizado: 2026-12-07 · Rama de trabajo: `v3/*` · Proyecto en la Torre: `masterplan-3`

## Objetivo
Un plugin fácil de usar que entregue el plan de trabajo desde la primera sesión y construya rápido,
ordenado y por módulos, con instrucciones internas bien estructuradas, usable en Claude Code y,
en lo que se pueda, en otras herramientas de construcción.

**Problema.** La 2.0 pesa: 9 comandos y 9 fases, el plan de trabajo aparece recién en la fase 5,
los prompts que se escribe sola no tienen estructura fija y solo corre en Claude Code.

**Terminado significa.** La 3.0 publicada en el marketplace; un proyecto de ejemplo pasa de idea a
esqueleto corriendo con su `PLAN.md` en una sesión y en menos tiempo que con la 2.0; `npm test` y
`claude plugin validate` en verde; el mismo proyecto de ejemplo se puede seguir en Codex con el
`AGENTS.md` generado.

**Fuera de alcance.** Reescribir los kits existentes; soporte de herramientas que no lean archivos
del repo; un panel web propio.

## Módulos

| # | Módulo | Entregable | Se verifica con | Estado |
|---|---|---|---|---|
| 0 | Contrato de instrucciones | Skill `arquitecto-prompts`, `brief`, `goal`, `instruccion revisar`, hook `MP-INS-01` | `npm test` (tests/contrato.test.mjs) | Hecho · `9c4fbe3` |
| 1 | Entrada única | 4 comandos (`empezar`, `seguir`, `cambio`, `auditar`); preferencias al instalar (`userConfig`) | Test de referencias sin comandos huérfanos; `plugin validate` | Hecho · `49eebab` |
| 2 | Plan desde el inicio | `PLAN.md` en la primera sesión (módulos, olas, hitos, estimación) | `masterplan.mjs validar` exige `PLAN.md` desde la fase 1 | Hecho · `49eebab` |
| 3 | Proyecto por módulos | `src/modules/<módulo>` con contrato y pruebas; `masterplan.mjs modulo nuevo <nombre>`; límites revisados por máquina | Proyecto de ejemplo: el chequeo de límites sale 1 al importar entre módulos sin pasar por su contrato | Hecho · `49eebab` |
| 4 | Goal | Hook Stop que sigue hasta cumplir la meta de la ola; `goal` en cada cierre de ola | Test del hook con meta cumplida y no cumplida | Hecho · `49eebab` (estado en .git desde el siguiente commit) |
| 5 | Workflows y loops | `workflows/ola.js` (constructores en paralelo → revisor y seguridad); `/loop` y Monitor para CI y deploys | Ola de ejemplo corrida como workflow, con evidencia por tarea | Hecho · `49eebab` |
| 6 | Mod 2.0 | Panel con plan y avance por módulo, franja con el siguiente paso, avisos del gate | `claude plugin test` del mod | Hecho · `49eebab` |
| 7 | Kits nuevos | `kit-modulos`, `kit-pruebas`, `kit-ci` con plantillas que se prueban solas | Test de kits (dos mitades) y plantillas ejecutadas en CI | Hecho · `49eebab` |
| 8 | Portabilidad | Ver abajo | Proyecto de ejemplo seguido en Codex con el `AGENTS.md` generado | Hecho · `49eebab` |
| 9 | Medición | Evals sobre 2 o 3 proyectos de ejemplo; tiempos 2.0 frente a 3.0 | Informe en `docs/medicion-3.0.md` | Hecho · `49eebab` |

## Módulo 8 · Portabilidad

**Idea.** El núcleo de Masterplan ya es portable: fases, kits y contrato son Markdown, y
`masterplan.mjs` es Node sin dependencias. Lo propio de Claude Code (hooks, mod, agentes, comandos,
`/goal`, `/loop`) se queda como capa extra. La garantía que en Claude Code da el hook, en las demás
herramientas la da el CLI: `validar`, `instruccion revisar` y el gate se corren como pasos
obligatorios del flujo y en CI.

**Entregables.**
1. `masterplan.mjs exportar <destino>` genera desde las mismas fuentes:
   - `AGENTS.md` (Codex y herramientas que lo leen): reglas, flujo por fases, comandos del CLI y
     definición de terminado, en menos de 200 líneas.
   - Las variantes que la investigación confirme (por ejemplo reglas para Cursor o el formato de
     Antigravity), cada una con su prueba de formato.
2. Prompt de arranque único para herramientas sin archivos de reglas (chat con acceso al repo):
   pega el prompt, lee `AGENTS.md` y sigue.
3. CI del proyecto generado (`kit-deploy`) que corre `validar`, `deriva` e `instruccion revisar`
   sobre `masterplan/olas/`, para que las reglas se cumplan en cualquier herramienta.

**Primero investigar (antes de construir).** Verificar en documentación oficial y con fecha qué lee
hoy cada herramienta: Codex (AGENTS.md, skills, hooks), Antigravity, Grok, Cursor y Hermes. Sin
fuente verificada no se promete soporte; se documenta como "no verificado".

## Orden y paradas
- Un módulo por rama `v3/<módulo>`, con su commit y sus pruebas en verde antes del siguiente.
- Orden: 0 → 1 → 2 → 3 → 8 → 4 → 5 → 6 → 7 → 9. La portabilidad va temprano para que los módulos
  siguientes nazcan portables.
- Confirmación de Alexander antes de: publicar en el marketplace, cambiar la versión, push a `main`.
