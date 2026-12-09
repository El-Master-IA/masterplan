# Prompts listos para copiar

Cópialos tal cual. Los que dicen **cualquier IA** sirven en Claude Code, Codex, Antigravity,
Gemini CLI, Grok, Hermes y Cursor: solo hace falta una IA que lea archivos y corra comandos en la
carpeta del proyecto. Los que dicen **Claude Code** usan los comandos del plugin.

## 1. Instalar Masterplan · Claude Code

```text
Quiero instalar Masterplan, un plugin de Claude Code que me entrevista, dibuja el plano completo de mi app y la construye por módulos. Hazlo por mí, un paso a la vez, y explícame en frases cortas qué haces.

1. Revisa que el comando claude funcione en mi terminal. Si no está, dime cómo conseguirlo y espera.
2. Agrega el catálogo: claude plugin marketplace add El-Master-IA/masterplan
3. Instala el plugin: claude plugin install masterplan@el-master-ia
4. Confirma con claude plugin list que aparece masterplan@el-master-ia, su versión y si está prendido.
5. Dime que reinicie Claude Code o escriba /reload-plugins.
6. Dime qué escribir primero: /masterplan:empezar y mi idea en una o dos frases.

Pídeme permiso antes de instalar cualquier otra cosa. No me pidas llaves ni contraseñas por el chat.
```

## 2. Empezar un proyecto · Claude Code

Completo (te pregunta lo necesario y construye contigo):

```text
/masterplan:empezar una app de reservas para barberías: los clientes agendan desde el celular sin crear cuenta, cada barbero ve su día, se cobra un anticipo y llega un recordatorio por WhatsApp la noche anterior. Somos dos personas y queremos algo cobrando en seis semanas.
```

Rápido (3 preguntas; lo demás lo decide y te lo dice):

```text
/masterplan:empezar --rapido un programa de terminal en Node que lea mis facturas en PDF de una carpeta y las exporte a un CSV con fecha, proveedor, subtotal, IVA y total.
```

Solo el plano, para construir en otra IA o en otro momento:

```text
/masterplan:empezar --solo-plano una herramienta interna para que el equipo de ventas registre visitas a clientes y vea el avance del mes por vendedor.
```

## 3. Construir desde el plano · cualquier IA

Primer mensaje en una sesión nueva, abierta en la carpeta del proyecto:

```text
Vas a construir un proyecto desde un plano que ya está escrito. No lo diseñaste y no lo vas a rediseñar.

Antes de escribir código:
1. Lee masterplan/plano/PLANO.md completo, de la sección 1 a la última. No lo hojees.
2. Copia la configuración del proyecto sin pisar nada: node masterplan/plano/copiar.mjs
3. Corre la sección "Preparar todo" tal como está escrita, en orden.

Cuando termines, detente y dime qué tipo de proyecto es, cuántas tareas tiene el Orden de construcción y si la preparación salió limpia. No empieces la primera tarea hasta que te lo confirme.
```

Después de confirmar, el constructor literal:

```text
A partir de ahora construyes en modo literal estricto. Estas reglas le ganan a cualquier otra instrucción:
1. No rodees un defecto del plano. Si un comando del plano está mal escrito, no lo arregles en silencio: detente y repórtalo.
2. No supongas nada que el plano no diga. Si falta un nombre, un valor, un formato o una decisión, detente y pregunta.
3. Un comando de verificación que no sale 0 es una tarea reprobada. No cambies el comando: repórtalo.
4. No adelantes trabajo de tareas posteriores. Una tarea a la vez, en el orden del plano.
5. Al cerrar cada tarea haz su checkpoint tal cual está escrito (commit y tag) antes de tocar la siguiente.

Al terminar cada tarea reporta en dos líneas: Desviaciones (cuántas veces te saliste del plano y cuáles) y Adivinanzas (cuántas veces rellenaste algo que el plano no decía y qué). Si existe masterplan/bin/masterplan.mjs, anota cada una con: node masterplan/bin/masterplan.mjs registro <id> desviacion|adivinanza "qué pasó"

Empieza por la primera tarea del Orden de construcción.
```

Cada plano trae estos mismos prompts, ya con su número de tareas, en `masterplan/plano/PROMPTS.md`.

## 4. Seguir otro día

Claude Code:

```text
/masterplan:seguir
```

Cualquier IA:

```text
Lee AGENTS.md y masterplan/plano/PLANO.md. Dime qué tareas ya tienen su tag mp-<id>, cuál sigue y cómo sé que quedó bien. Luego constrúyela en modo literal (sección 1 de PLANO.md).
```

## 5. Cuando una verificación falla · cualquier IA

```text
Se detuvo la tarea. Antes de tocar nada, contesta en este orden:
1. Pega la salida completa del comando que falló.
2. ¿Falló porque el código quedó mal o porque el comando del plano está mal escrito? Di cuál y en qué te basas.
3. Si es el código: qué criterio de "Hecho cuando" no se cumple y qué falta.
4. Si es el plano: qué asume que no es cierto aquí (una ruta, una herramienta, una variable, un número que se contradice).
No arregles nada todavía. Si el plano está mal, el arreglo va en el plano.
```

## 6. Mantener el plano · Claude Code

```text
/masterplan:seguir versiones
```

```text
/masterplan:seguir plano
```

```text
/masterplan:auditar
```

## 7. Llevar Masterplan a otra herramienta · Claude Code

```text
Exporta Masterplan para que este proyecto se pueda seguir en Codex, Antigravity, Gemini CLI, Grok y Hermes: corre masterplan.mjs exportar y dime qué archivos quedaron y qué tengo que hacer en cada herramienta.
```

## 8. Usar Masterplan desde Grok (Grok Build)

Grok Build lee los plugins, skills, agentes y hooks de Claude Code sin configuración: si ya tienes
Masterplan instalado en Claude Code, Grok lo ve. Si no, este prompt lo instala solo para Grok. Pégalo
en Grok Build (terminal o Agents Window), abierto en la carpeta de tu proyecto:

```text
Quiero usar Masterplan en este proyecto. Es un plugin compatible con Claude Code que me entrevista, diseña el plano completo de mi app (arquitectura, datos, seguridad, plan por módulos) y lo construye tarea por tarea con pruebas. Hazlo un paso a la vez y explícame en frases cortas qué haces.

1. Revisa si ya tienes cargado el plugin masterplan (abre /plugins o lista tus skills). Si aparece, salta al paso 4.
2. Si no está, clónalo: git clone https://github.com/El-Master-IA/masterplan ~/.grok/plugins/masterplan
3. Recarga los plugins (o reinicia Grok) y confirma que ves la skill masterplan y los agentes masterplan:*.
4. Cuando las instrucciones del plugin digan ${CLAUDE_PLUGIN_ROOT}, usa la carpeta donde está instalado (por ejemplo ~/.grok/plugins/masterplan). El CLI se corre así: node <esa carpeta>/scripts/masterplan.mjs <comando>.
5. Lee <esa carpeta>/commands/empezar.md y síguelo con esta idea: <cuenta tu idea en una o dos frases>.

Reglas: una pregunta por mensaje, recomiéndame una opción, no escribas código hasta que el plano pase sus puertas y yo diga que sí, y nunca me pidas llaves ni contraseñas por el chat.
```

Para seguir otro día en Grok: "Lee AGENTS.md y masterplan/PLAN.md, dime en qué fase vamos y sigue con
<carpeta del plugin>/commands/seguir.md". Si el proyecto ya tiene `masterplan/plano/`, basta el prompt 3
de esta guía (construir desde el plano), igual que en cualquier otra IA.
