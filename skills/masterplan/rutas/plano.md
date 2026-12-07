# Ruta · Plano autosuficiente

Objetivo: entregar un plano que otra sesión, en Claude Code o en cualquier otra IA, construye sin
preguntar y sin el plugin. Es el entregable del camino **arquitecto** (`/masterplan:empezar
--solo-plano`) y el paso final de la fase 5 en el camino constructor.

## 1. Antes de generar
- Corre `node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" validar`. Con un BLOCKER o un MAJOR
  (incluidos los errores conocidos PL-01 a PL-08) no generes: corrígelos primero.
- Avisa en una línea: "Genero el plano (menos de un minuto) y te digo cómo construirlo."

## 2. Generar
`node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" plano --escribir`

Deja en `masterplan/plano/`:

| Archivo | Para quién |
|---|---|
| `PLANO.md` | Para quien construye: todo el diseño y el orden de construcción, cada tarea con Hacer, Hecho cuando, Verificar, Checkpoint y punto de retorno |
| `PROMPTS.md` | Para la persona: 5 prompts listos para pegar (arrancar, constructor literal, seguir otro día, cuando falla una verificación, revisar el plano) |
| `tareas.json` | Para la IA: el mismo plan como lista de tareas |
| `proyecto/` | Se copia a la raíz: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` y el CLI en `masterplan/bin/` |
| `copiar.mjs` | Copia `proyecto/` sin pisar archivos; igual en Windows, macOS y Linux |

Si el comando dice que falta un documento, el plano no se entrega con huecos: vuelve a la fase que
lo escribe.

## 3. Entregar a la persona
En 5 líneas como máximo:
1. Dónde quedó (`masterplan/plano/PLANO.md`, cuántas tareas y olas).
2. Que lo lea con el prompt 5 de `PROMPTS.md` si quiere saber a qué le dice que sí.
3. Cómo construir: abrir una **sesión nueva** en esta carpeta (Claude Code, Codex, Antigravity,
   Gemini CLI, Grok, Hermes o Cursor) y pegar el prompt 1; después de confirmar, el prompt 2.
4. Que el constructor va a reportar desviaciones y adivinanzas; con 0 y 0 el plano se sostuvo solo.
5. Con Claude Code y el plugin también puede seguir aquí con `/masterplan:seguir`.

## 4. Al volver con un reporte
Si la persona trae desviaciones o adivinanzas de la construcción, anótalas
(`masterplan.mjs registro <id> desviacion|adivinanza "…"`), corrige el plano donde faltaba la
decisión y regenera con `plano --escribir`.
