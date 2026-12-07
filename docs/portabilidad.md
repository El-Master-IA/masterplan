# Portabilidad · qué lee cada herramienta

Investigado en documentación oficial el 2026-12-07. Base del comando `masterplan.mjs exportar`.
Lo que no tiene fuente queda como "no verificado".

## Qué genera `exportar`

| Archivo | Lo leen |
|---|---|
| `AGENTS.md` (bloque entre `<!-- masterplan:inicio -->` y `<!-- masterplan:fin -->`, respeta lo demás) | Codex, Antigravity, Grok Build (CLI y Agents Window, antes Cursor), Hermes |
| `GEMINI.md` con `@AGENTS.md` | Gemini CLI, Antigravity |
| `.agents/skills/<skill>/SKILL.md` con solo `name` y `description` | Codex, Gemini CLI, Antigravity, Grok Build (Agents Window), Hermes (tras `hermes skills trust`) |
| `masterplan/bin/masterplan.mjs` + `contrato.mjs` | Cualquiera que ejecute comandos de terminal |

Los agentes del plugin salen como skills `agente-<nombre>` y los comandos como `mp-<nombre>`, que es
como Codex y Antigravity convierten los plugins de Claude. Los hooks y el mod no se exportan: los
formatos de hooks se parecen entre herramientas pero los nombres de sus herramientas internas
cambian, y es lo más frágil de portar. Su papel lo cumplen los comandos del CLI corridos como pasos
del flujo (`validar`, `instruccion revisar`, `modulo revisar`, gate) y en CI (`masterplan:kit-ci`).

## Fichas

- **Codex (OpenAI).** `AGENTS.md` de la raíz git al directorio de trabajo, tope combinado 32 KiB.
  Skills en `.agents/skills`. Hooks en `.codex/hooks.json` (proyecto de confianza). Los custom
  prompts están deprecados en favor de skills. Fuentes: https://learn.chatgpt.com/docs/agent-configuration/agents-md,
  https://learn.chatgpt.com/docs/build-skills, https://learn.chatgpt.com/docs/hooks
- **Antigravity (Google).** `AGENTS.md` o `GEMINI.md` y `.agents/rules/*.md` (con frontmatter
  `trigger`). Skills en `.agents/skills` (solo `description` obligatoria). Hooks en
  `.agents/hooks.json`. `/migrate-agent-settings` importa skills y comandos de Claude Code, no hooks.
  Fuentes: https://antigravity.google/docs/rules/, https://antigravity.google/docs/skills/,
  https://antigravity.google/docs/migration/claude-code/
- **Grok Build (xAI, antes Cursor).** La app de escritorio de Cursor se renombró Grok Build
  (las URLs de cursor.com/docs redirigen a docs.grok.com). La CLI `grok` lee `AGENTS.md`,
  `CLAUDE.md` y `.grok/rules/*.md`, ignora `.mdc`; dice leer plugins, skills y hooks de Claude Code
  sin configuración. La Agents Window lee `.cursor/rules/*.mdc`, `AGENTS.md` y `.agents/skills`.
  Fuentes: https://docs.grok.com/build/features/project-rules.md,
  https://docs.grok.com/build/features/skills-plugins-marketplaces, https://docs.grok.com/build/agents-window/skills
- **Gemini CLI.** `GEMINI.md` con imports `@archivo.md`. Skills en `.agents/skills` o
  `.gemini/skills`. Comandos TOML en `.gemini/commands`. Fuente:
  https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/gemini-md.md
- **Hermes Agent (Nous Research).** Lee el primer archivo que encuentre de `.hermes.md`/`HERMES.md`,
  `AGENTS.md`, `CLAUDE.md`, `.cursorrules` (tope ~20.000 caracteres). Skills de proyecto en
  `.agents/skills` solo tras `hermes skills trust`. Hooks y comandos: no verificado. Fuente:
  https://hermesagent.com/docs/user-guide/features/context-files

## No verificado
Dónde guarda comandos Grok Build (Agents Window), si la CLI de Grok lee `.agents/skills` de
proyecto, el manifiesto de plugins de Grok, hooks y comandos de Hermes.

## Cómo se usa
En el proyecto, con el plugin instalado en Claude Code:
`node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" exportar` (o `--herramientas=codex,gemini`).
Sin Claude Code: clona el repo del plugin y corre `node <repo>/scripts/masterplan.mjs exportar`
desde la raíz del proyecto. Después abre el proyecto en la herramienta y pide "sigue con mi
proyecto": `AGENTS.md` le dice qué leer y qué comandos correr.
