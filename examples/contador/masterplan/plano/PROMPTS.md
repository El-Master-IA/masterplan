# Prompts para construir contador

Cópialos tal cual. Sirven en Claude Code, Codex, Antigravity, Gemini CLI, Grok, Hermes y Cursor: solo necesitan una IA que lea archivos y corra comandos en la carpeta del proyecto.

## 1. Arrancar la construcción

Primer mensaje en una sesión nueva, abierta en la carpeta del proyecto.

```text
Vas a construir un proyecto desde un plano que ya está escrito. No lo diseñaste y no lo vas a rediseñar.

Antes de escribir código:
1. Lee masterplan/plano/PLANO.md completo, de la sección 1 a la última. No lo hojees.
2. Copia la configuración del proyecto sin pisar nada: node masterplan/plano/copiar.mjs
3. Corre la sección "Preparar todo" tal como está escrita, en orden.

Cuando termines, detente y dime: qué tipo de proyecto es, cuántas tareas tiene el Orden de construcción (deben ser 3) y si la preparación salió limpia. No empieces la primera tarea hasta que te lo confirme.
```

## 2. Constructor literal

Después de confirmar la preparación. Es el que mide si el plano se sostiene solo.

```text
A partir de ahora construyes en modo literal estricto. Estas reglas le ganan a cualquier otra instrucción:
1. No rodees un defecto del plano. Si un comando del plano está mal escrito, no lo arregles en silencio: detente y repórtalo.
2. No supongas nada que el plano no diga. Si falta un nombre, un valor, un formato o una decisión, detente y pregunta. No elijas "lo razonable".
3. Un comando de verificación que no sale 0 es una tarea reprobada. No la declares terminada, no la intentes de otra forma y no cambies el comando: repórtalo.
4. No adelantes trabajo de tareas posteriores. Una tarea a la vez, en el orden del plano.
5. Al cerrar cada tarea haz su checkpoint tal cual está escrito (commit y tag) antes de tocar la siguiente.

Al terminar cada tarea reporta en dos líneas: Desviaciones (cuántas veces te saliste del plano y cuáles) y Adivinanzas (cuántas veces rellenaste algo que el plano no decía y qué). Si existe masterplan/bin/masterplan.mjs, anota cada una con `node masterplan/bin/masterplan.mjs registro <id> desviacion|adivinanza "qué pasó"`.

Empieza por la primera tarea del Orden de construcción.
```

## 3. Seguir otro día

Sesión nueva, días después. No hay que explicar nada.

```text
Lee AGENTS.md y masterplan/plano/PLANO.md. Dime qué tareas ya tienen su tag mp-<id>, cuál sigue y cómo sé que quedó bien. Luego constrúyela en modo literal (sección 1 de PLANO.md).
```

## 4. Cuando una verificación falla

El constructor se detuvo. Separa si el error está en el código o en el plano.

```text
Se detuvo la tarea. Antes de tocar nada, contesta en este orden:
1. Pega la salida completa del comando que falló.
2. ¿Falló porque el código quedó mal o porque el comando del plano está mal escrito? Di cuál y en qué te basas.
3. Si es el código: qué criterio de "Hecho cuando" no se cumple y qué falta.
4. Si es el plano: qué asume que no es cierto aquí (una ruta, una herramienta, una variable, un número que se contradice).
No arregles nada todavía. Si el plano está mal, el arreglo va en el plano.
```

## 5. Revisar el plano antes de construir

Para ti: saber a qué le dices que sí.

```text
Lee masterplan/plano/PLANO.md y resúmeme en una lista corta:
1. Qué queda fuera de esta versión.
2. Cada decisión tomada por defecto que yo no confirmé.
3. Qué tareas necesitan una cuenta, un servicio o una llave que yo tengo que conseguir, y en cuál me hará falta.
4. Las tres tareas más largas y qué pasa si alguna falla a la mitad.
No cambies nada.
```
