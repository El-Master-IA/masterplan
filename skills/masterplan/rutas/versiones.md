# Ruta · Poner al día las versiones

Objetivo: un plano de hace semanas sigue bien en su diseño, pero sus versiones pueden haber
cambiado. Esta ruta las vuelve a consultar en el registro oficial y dice qué cambió, sin tocar el
diseño.

1. Avisa: "Reviso N paquetes en sus registros (menos de un minuto)."
2. Corre `node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" versiones revisar` (sin aplicar) y
   muestra la tabla: igual, parche, menor, **MAYOR (rompe)**, deprecado o sin verificar.
3. Para cada salto mayor: despacha `masterplan:investigador` con ese paquete para traer los
   cambios que rompen, y di qué tareas o documentos del plano los tocan
   (`grep -rn "<paquete>" masterplan/`).
4. Para cada deprecado o sin verificar: recomienda el reemplazo o la verificación manual; no lo
   dejes pasar en silencio.
5. Con el "sí" de la persona: `versiones revisar --aplicar` escribe los parches y menores en
   `proyecto.json.versiones` y en los documentos. Las mayores solo con `--incluir-mayores` y después
   de ajustar las tareas afectadas.
6. Regenera `plan --escribir` y, si existe `masterplan/plano/`, `plano --escribir`.

Registros soportados: npm, PyPI y crates.io. Otro origen sale como "sin verificar" y se revisa a
mano en su fuente oficial.
