---
description: "Inicia un proyecto Masterplan o retoma el que ya existe en esta carpeta, y entrega el plan de trabajo desde la primera sesión. Con --rapido: 3 preguntas y defaults declarados. Con --solo-plano: diseña y entrega un plano que cualquier IA construye"
argument-hint: "[--rapido | --solo-plano] [tu idea en una frase]"
---

Carga la skill `masterplan` y sigue sus reglas en todo el turno.

Argumentos: $ARGUMENTS

1. Si los argumentos empiezan con `--rapido`, lee completo
   `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/rapido.md` y ejecútalo con el resto de la idea;
   no sigas con los pasos de abajo.
   Si empiezan con `--solo-plano` (o la persona dice que solo quiere el plano, o que va a construir
   en otra herramienta), anota `proyecto.json.camino: "arquitecto"` al crear el contrato, sigue
   los pasos de abajo con el resto de la idea y, al cerrar la fase 5, ejecuta
   `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/rutas/plano.md` en vez de construir.
2. Lee `${CLAUDE_PLUGIN_ROOT}/skills/masterplan/fases/0-contexto.md` completo y ejecútalo.
3. Si ya existe `masterplan/proyecto.json`, no empieces de cero: lee `masterplan/PLAN.md`, el
   último relevo y el buzón, dile a la persona en 3 líneas dónde quedó y continúa en la fase que
   marca `proyecto.json.fase`.
4. Si no existe y hay código, despacha `masterplan:explorador`; si no hay código, crea el contrato
   y pasa a la fase 1 con la idea de arriba como respuesta a la primera pregunta.
5. Si no hay idea y no hay proyecto, abre con una sola pregunta: qué quiere construir y qué se rompe
   hoy porque no existe.
6. Al cerrar la fase 2 (o la fase 1 en modo rápido) entrega el plan de trabajo:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" plan --escribir` y muéstralo.
