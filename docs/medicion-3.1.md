# Medición · Masterplan 3.1 · construcción a ciegas

Medido el 2026-12-07 sobre la rama `v3.1/arquitecto`, Claude Code 2.1.334.

## La prueba

Un plano sirve si alguien que no estuvo en el diseño lo construye sin preguntar. Así se mide:

1. Masterplan genera el plano del proyecto de ejemplo `examples/contador` (un programa de terminal
   que cuenta palabras, líneas y caracteres; 3 tareas en 3 olas) con `masterplan.mjs plano --escribir`.
2. Se copia **solo** la carpeta `masterplan/` a una carpeta vacía con `git init`.
3. Otra sesión de Claude (`claude -p`, modelo Sonnet) construye con el prompt del constructor
   literal. Va **sin el plugin y sin la configuración del usuario** (`--setting-sources project`),
   sin servidores MCP y sin skills (`--disable-slash-commands`), con permisos limitados a `node`,
   `git`, `npm`, lectura y escritura de archivos.
4. Se cuentan las tareas cerradas con su tag, las **desviaciones** (veces que se salió del plano)
   y las **adivinanzas** (veces que rellenó algo que el plano no decía). Después se corre el gate en
   una copia limpia del repositorio.

Cada error del constructor se volvió un arreglo del plano o una regla nueva del validador, y el
ciclo siguiente se corrió con plano y constructor nuevos.

## Resultados

| Ciclo | Tareas | Desviaciones | Adivinanzas | Costo | Qué encontró → qué cambió |
|---|---|---|---|---|---|
| 1 | 2 de 3 | 2 | 2 | 0,41 USD · 59 s | La forma "segura" `status=0; cmd \|\| status=$?` la bloquea el control de permisos y en zsh `status` es de solo lectura → la variable pasa a `rc` y PL-03 marca `status`. La métrica de éxito usaba un `README.md` que nadie creaba → **PL-09**. El plano no decía qué hacer con otros errores de lectura ni qué archivo usar en la prueba → se agregó a la tarea y a los Non-Goals. `git init` se corría siempre → ahora es condicional. |
| 2 | 2 de 3 | 0 | 1 | 0,24 USD · 49 s | Un comando compuesto con comillas tampoco pasa los controles de permisos, y en PowerShell no correría → **`masterplan.mjs salida <código> -- <comando>`**, sin shell, igual en cualquier sistema. El plano no decía qué cuenta como salto de línea → se precisó (LF; CRLF cuenta como uno). |
| 3 | **3 de 3** | 1 | **0** | 0,31 USD · 64 s | Gate en copia limpia: pasa. La desviación: para el cierre había que entrar a otra carpeta → **`masterplan.mjs cierre`** clona y corre el gate sin cambiar de carpeta. Al clonar en Windows los saltos de línea cambian y con ellos el conteo de caracteres → **PL-10** (`.gitattributes`). Unos `\n` del ejemplo se volvían saltos reales en el plano → el ejemplo ya no usa escapes. |

| 4 | **3 de 3** | **0** | **0** | 0,25 USD · 48 s | Nada que corregir: todas las verificaciones salieron 0 y `cierre` pasó en una copia limpia. El plano se sostuvo solo. |

## Lectura

- El ciclo 1 pasó por el mismo camino que cualquier plano escrito "a mano": cada archivo se veía
  bien y aun así un constructor sin contexto se frenó en lo que nadie había decidido.
- Las tres causas de freno fueron **portabilidad** (shell, permisos de la IA, saltos de línea),
  **un dato que nadie creaba** y **decisiones pequeñas sin tomar**. Las dos primeras ahora las
  revisa la máquina (PL-03, PL-09, PL-10, `salida`, `cierre`); la tercera la frena el revisor del
  plano con una pregunta: ¿un constructor sin contexto podría seguirlo sin adivinar?
- Con 1 corrida por ciclo no hay significancia estadística. Para comparar versiones del plugin,
  repite cada ciclo 3 veces y agrega un segundo proyecto de ejemplo con base de datos.

## Cómo repetirla

```bash
cd examples/contador && node ../../scripts/masterplan.mjs plano --escribir
B=$(mktemp -d) && cp -r masterplan "$B/" && cd "$B" && git init -q
claude -p "<prompt 1 y 2 de masterplan/plano/PROMPTS.md, sin esperar confirmación>" \
  --model sonnet --setting-sources project --disable-slash-commands --permission-mode acceptEdits \
  --allowedTools "Bash(node *)" "Bash(git *)" "Bash(npm *)" Read Write Edit Glob Grep --max-budget-usd 4
node masterplan/bin/masterplan.mjs registro && node masterplan/bin/masterplan.mjs cierre
```
