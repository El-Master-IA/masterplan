# Workflows de Masterplan

Workflows dinámicos de Claude Code que trae el plugin. Un workflow es un script JavaScript que
orquesta varios subagentes; el runtime lo ejecuta en segundo plano y la sesión queda libre.

## `ola.js` · construir una ola completa

Construye en paralelo las tareas libres de una ola de la fase 6 y revisa el resultado. Es la
versión con script de `commands/ola.md`: mismas reglas de `skills/masterplan/fases/6-construir.md`,
sin que el conductor tenga que despachar a mano cada sesión.

### Cómo se invoca

Un plugin que trae un script en `workflows/` lo expone con el prefijo del plugin y el `meta.name`
del script. Aquí `meta.name` es `ola-workflow` (no `ola`, para no chocar con `/masterplan:ola`):

```text
/masterplan:ola-workflow
```

Con parámetros, que el script lee del global `args` (todos opcionales):

| `args` | Efecto |
|---|---|
| número, o `{ "ola": 2 }` | Ola a construir. Sin él, la primera con tareas libres |
| `max` | Tope de agentes en paralelo. Nunca más de 6 ni más que `paralelo_max` del proyecto |
| `plugin_root` | Ruta absoluta del plugin (donde está `scripts/masterplan.mjs`). `${CLAUDE_PLUGIN_ROOT}` no existe en el shell de los agentes, así que el conductor la pasa; sin ella, el agente de preparación busca `masterplan/bin/masterplan.mjs` y luego bajo `~/.claude/plugins` |
| `autorizado` | `true` si la persona ya autorizó lanzar varias sesiones a la vez (lo que `ola --autorizar` deja guardado). Sin autorización y con más de una tarea, el workflow se detiene y lo dice |
| `base` | Rama contra la que se mide el diff de revisión. Por defecto, la rama actual del proyecto |

Ejemplo: `Run /masterplan:ola-workflow with args { "ola": 1, "plugin_root": "<ruta>", "autorizado": true }`.

### Requisitos

- Proyecto en fase 6, con `masterplan/plan/tareas.json` y árbol de git limpio.
- El CLI del plugin (`scripts/masterplan.mjs`) accesible, según `plugin_root` o `masterplan/bin/`.
- Workflows habilitados en Claude Code (no están desactivados con `disableWorkflows`).
- Un repositorio git donde crear worktrees: cada constructor corre con `isolation: 'worktree'`.
- Los agentes del plugin: `masterplan:constructor`, `masterplan:revisor-codigo` y
  `masterplan:auditor-seguridad`.

### Qué hace cada fase

1. **Preparar.** Un agente barato (`haiku`, esfuerzo bajo) corre
   `masterplan.mjs ola [n] --escribir --json` en la raíz del proyecto y devuelve el JSON tal cual:
   tareas a lanzar, `esperan`, `conflictos`, `confirmar`, `revision`, `rigor` y un brief completo
   por tarea (que ya cumple el contrato de seis secciones). Si no hay tareas libres, el workflow
   termina con `estado: "sin-tareas"`. Si el CLI pide confirmación y no llegó `autorizado`, termina
   con `estado: "requiere-confirmacion"`.
2. **Construir.** `parallel` de agentes `masterplan:constructor`, uno por brief, cada uno en un
   worktree aislado y en su rama `mp-<id>`, como dice el brief. Cada uno devuelve estado
   (`lista`, `bloqueada`, `con-dudas`), rama, commit, criterios, códigos de salida y dudas. El
   brief es el prompt, más una nota del workflow: cambiar a `mp-<id>` y no integrar.
   Si un brief llegó mutilado (le faltan secciones del contrato), el script lo envuelve con las
   seis secciones y apunta al archivo `masterplan/olas/ola-<n>/<id>.brief.md`.
3. **Revisar.** Sobre las ramas de las tareas que quedaron `lista`, en paralelo
   `masterplan:revisor-codigo` y `masterplan:auditor-seguridad`, con la regla de rigor de la fase 6:

   | Rigor | `revisor-codigo` | `auditor-seguridad` | Bloquean |
   |---|---|---|---|
   | `bajo` | una vez, diff acumulado de la ola | una vez, solo si hubo tareas de auth, datos, pagos o secretos | BLOCKER |
   | `medio` | una vez, diff acumulado | por tarea de auth, datos o pagos | BLOCKER y MAJOR |
   | `alto` | por tarea | por tarea sensible, y de la ola entera | BLOCKER y MAJOR |

   Una tarea es "sensible" por su `kit` (nombre con `auth`, `datos`, `pagos` o `secret`).
   Los revisores solo leen.

Devuelve `estado` (`lista-para-integrar` o `requiere-atencion`), un resumen por tarea (estado,
rama, commit, evidencia, dudas), los veredictos de cada revisión, los hallazgos que bloquean y los
que van al backlog.

### Qué queda para el conductor

El workflow no integra nada. Después de leer su resultado, el conductor, fuera del workflow:

- marca las tareas `en-curso` y `hecha` (`masterplan.mjs tarea <id> ...`);
- integra en orden de id (`git merge --no-ff mp-<id>`) y resuelve choques;
- corre el gate de `plan/gate.md` una vez con todas las ramas integradas;
- ejecuta el `checkpoint` y pone el tag `mp-T*` de cada tarea;
- manda a `masterplan/backlog.md` los hallazgos no bloqueantes (`al_backlog`);
- corrige o bloquea lo que quedó `bloqueada` o con hallazgos que bloquean (máx. 2 intentos);
- escribe el relevo (`masterplan.mjs relevo`), borra ramas y worktrees integrados y pasa a la ola siguiente.

Publicar, cobrar, mensajes a terceros y llaves siguen siendo de la persona.

### Límites del diseño

- Máximo 6 agentes en paralelo. Si la ola trae más tareas, las sobrantes se listan en `aplazadas`
  (nada se descarta en silencio) y se lanzan en otra ejecución.
- El script solo coordina: no toca archivos ni corre comandos; lo hacen los agentes.
- Un workflow no puede pedir datos a la persona a mitad de camino, por eso la confirmación de
  paralelo se resuelve antes con `autorizado`.
- No usa `Date`, `Math.random` ni `import()`: el runtime los prohíbe.

### Documentación consultada

- Workflows (script, `agent`, `parallel`, `phase`, `log`, `args`, `schema`, reanudación): https://code.claude.com/docs/en/workflows.md
- Workflows en plugins (carpeta `workflows/` y nombre `/<plugin>:<meta.name>`): https://code.claude.com/docs/en/workflows.md#distribute-a-workflow-in-a-plugin
- Componentes de plugin (`workflows/` en el explorador, ejemplo `/my-plugin:audit-routes`): https://code.claude.com/docs/en/plugins/components.md
- Campo `workflows` del manifiesto y ubicación por defecto: https://code.claude.com/docs/en/plugins/manifest-reference.md

### Pendiente de confirmar

- `agent()` con `model`, `effort`, `isolation`, `agentType`, `label` y `phase` figura en la
  referencia interna de scripting de Claude Code (skill `workflow-authoring`), no en la página
  pública de workflows, que solo ejemplifica `agent(prompt, { schema, label })`. Si una versión
  rechaza alguna opción, quitarla de `ola.js`.
- Que `agentType: 'masterplan:constructor'` resuelva agentes de plugin con ese espacio de nombres
  no está documentado de forma explícita; la referencia dice que se resuelve "del mismo registro que
  la herramienta Agent", donde esos agentes sí existen.
- Que un `isolation: 'worktree'` conserve el commit hecho en la rama `mp-<id>` cuando el agente
  cambia de rama dentro del worktree: el worktree solo se borra si no hubo cambios, y la rama
  persiste en el repo, pero conviene probarlo en una ola de una sola tarea antes de confiar en él.
- El hook `MP-INS-01` revisa despachos a agentes `masterplan:*`; no se probó contra los prompts de
  este workflow (no se ejecutó).
- `node --check` no acepta el `return` de nivel superior que el runtime sí permite: ver la nota de
  verificación abajo.

### Verificación de sintaxis

`export const meta` y `await` de nivel superior son válidos como módulo ES, pero el `return` final
del script no lo es en Node (el runtime lo ejecuta dentro de una función asíncrona). Para revisar
la sintaxis con Node:

```bash
(echo "let args,agent,parallel,phase,log;(async()=>{"; sed 's/^export const meta/const meta/' workflows/ola.js; echo "})()") > /tmp/ola-wrap.mjs && node --check /tmp/ola-wrap.mjs
```
