# Plantillas del contrato de instrucciones

Cada plantilla trae las seis secciones. Cambia lo que está entre `<>`; lo demás se queda.

## Despacho de un revisor o auditor (fases 4, 6 y 7)

```markdown
# Revisión · <qué> · <fase/ola>

## Objetivo
Encontrar los defectos de <diff de la ola n | documento X> contra <criterios, specs o checklist>. Termina cuando cada hallazgo tiene severidad y archivo:línea.

## Contexto
- Proyecto: <ruta absoluta> · perfil <perfil> · rigor <rigor>
- Qué cambió: `git diff <base>..<rama>` (o la lista de archivos)
- Contra qué se revisa: <rutas de specs, seguridad.md, criterios de las tareas>

## Entregable
Tabla con: severidad (BLOCKER/MAJOR/MINOR), archivo:línea, qué falla, cómo se reproduce, arreglo sugerido. Sin hallazgos: la palabra "PASS" y qué revisaste.

## Límites
Solo lees: no editas archivos ni haces commits. Reportas solo lo que puedes señalar en el código; lo especulativo va marcado `ESPECULATIVO`.

## Verificación
Cada BLOCKER y MAJOR trae el comando o la línea que lo demuestra (`<comando>` y su salida, o la cita del código).

## Si no sabes
Si un criterio es ambiguo o falta un archivo para juzgar, anótalo como pregunta abierta al final en lugar de suponer.
```

## Sesión nueva o paso de workflow

```markdown
# <Tarea> · <proyecto>

## Objetivo
<qué deja hecho>. Termina cuando <condición observable>.

## Contexto
- Proyecto: <ruta absoluta>; worktree <ruta> en la rama <rama>
- Decidido: <fragmento de proyecto.json o decisiones.log>
- Lee solo: <2 a 5 rutas>

## Entregable
<archivos y formato del último mensaje>. Avisa al conductor por el buzón al terminar.

## Límites
<archivos que puede tocar>. Lo que salga de ahí se reporta. Producción, cobros, mensajes y borrados quedan para la persona.

## Verificación
`<comando>` sale con 0; pega la salida en `masterplan/evidencia/<id>.txt`.

## Si no sabes
Detente, escribe la duda en tu último mensaje y marca la tarea "bloqueada" tras tres intentos fallidos.
```

## Condición de `/goal`

Sale de `masterplan.mjs goal [n]`. Reglas para escribir una a mano:

- Estado final medible y demostrable **en la conversación**: el evaluador solo lee lo que se mostró,
  no corre comandos. Pide que se muestre la salida (`masterplan.mjs estado`, el gate con su código de
  salida).
- Restricciones explícitas: qué no hace (producción, cobros, mensajes, borrados).
- Salida de emergencia: "si una tarea queda bloqueada o algo requiere a la persona, detente y dilo".
- Límite: "o detente después de N turnos". Máximo 4.000 caracteres.

```text
/goal Ola 2 de Masterplan integrada: T05, T06 y T07 en "hecha" con su tag mp-<id>. Demuéstralo mostrando la salida de `masterplan.mjs estado` y `npm run lint`, `npm run typecheck`, `npm test` saliendo con 0 después de la última integración. No publiques a producción ni borres datos. Si una tarea queda bloqueada, detente y dilo. O detente después de 24 turnos.
```

## Prompt de `/loop`

Para vigilar algo que cambia solo (CI, deploy de preview, sesiones de una ola). Con intervalo si el
ritmo es fijo; sin intervalo si varía. Lleva su condición de parada.

```text
/loop 10m Revisa el CI de la rama <rama> con `gh pr checks <n>`. Si todo pasó, dilo y termina el bucle. Si algo falló, trae el log del paso que falló con `gh run view <id> --log-failed`, resume la causa en 3 líneas y detén el bucle para que la persona decida. No hagas push ni reintentes el CI por tu cuenta.
```
