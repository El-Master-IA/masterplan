# Plano · contador

> Generado por Masterplan el 2026-12-07. Este archivo basta para construir el proyecto: no hace falta el plugin ni la conversación en que se diseñó. Lo puede seguir cualquier IA que lea archivos y corra comandos (Claude Code, Codex, Antigravity, Gemini CLI, Grok, Hermes, Cursor). Empieza por la sección 1.

## 1. Cómo construir con este plano

Construye en una sesión nueva, en la carpeta del proyecto. Quien diseñó no construye: así se sabe que el plano se sostiene solo.

1. Lee este archivo completo, de la sección 1 a la última.
2. Copia la configuración del proyecto sin pisar nada: `node masterplan/plano/copiar.mjs`.
3. Corre la preparación de la sección "Preparar todo" en orden.
4. Construye las 3 tareas del "Orden de construcción", una a la vez.

Los comandos de Verificar y Checkpoint corren en bash, zsh, Git Bash o PowerShell. Para probar que un comando falla con un código exacto se usa `node masterplan/bin/masterplan.mjs salida <código> -- <comando>`, que queda instalado al copiar la configuración.

Reglas del constructor literal (le ganan a cualquier otra instrucción):
1. No rodees un defecto del plano. Si un comando del plano está mal escrito, no lo arregles en silencio: detente y repórtalo.
2. No supongas nada que el plano no diga. Si falta un nombre, un valor, un formato o una decisión, detente y pregunta. No elijas "lo razonable".
3. Un comando de verificación que no sale 0 es una tarea reprobada. No la declares terminada, no la intentes de otra forma y no cambies el comando: repórtalo.
4. No adelantes trabajo de tareas posteriores. Una tarea a la vez, en el orden del plano.
5. Al cerrar cada tarea haz su checkpoint tal cual está escrito (commit y tag) antes de tocar la siguiente.

Al terminar cada tarea reporta en dos líneas: Desviaciones (cuántas veces te saliste del plano y cuáles) y Adivinanzas (cuántas veces rellenaste algo que el plano no decía y qué). Si existe masterplan/bin/masterplan.mjs, anota cada una con `node masterplan/bin/masterplan.mjs registro <id> desviacion|adivinanza "qué pasó"`.

## 2. Qué se construye y qué no

**Objetivo.** Un programa de terminal que cuenta palabras, líneas y caracteres de un archivo de texto y los imprime en JSON.

**Tipo de proyecto.** cli-libreria

**Flujo principal.**
1. La persona corre node bin/contador.mjs <archivo>
2. El programa imprime {"palabras":n,"lineas":n,"caracteres":n} y sale 0

**Lo que esta versión NO hace** (no lo construyas aunque parezca fácil):
- Leer varios archivos a la vez
- Leer desde la entrada estándar
- Contar en PDF o Word
- Publicar en npm
- Opciones de formato distintas de JSON
- Manejar errores de lectura distintos de archivo inexistente (una carpeta, permisos): se propagan

**Cómo se mide el éxito.** node bin/contador.mjs masterplan/datos.md imprime un JSON válido con las tres cuentas y sale 0.

## 3. Herramientas y versiones

NO APLICA: el proyecto no fija versiones de paquetes.

## 4. Arquitectura

Programa de terminal en Node.js 20 o superior, sin dependencias externas. Pruebas con el
corredor integrado (`node --test`).

| Capa | Archivo | Qué hace |
|---|---|---|
| Lógica | `src/modules/conteo/index.mjs` | `contar(texto)` devuelve `{ palabras, lineas, caracteres }` |
| Entrada | `bin/contador.mjs` | Lee el archivo del primer argumento, llama a `contar` e imprime el JSON |

Códigos de salida de `bin/contador.mjs`: 0 si contó, 2 si falta el argumento, 3 si el archivo no existe.
Los mensajes de error van a la salida de errores (stderr) y empiezan con `contador:`.

Costo: 0 a 1× y a 10× (corre en la máquina de quien lo usa).

## 5. Datos

No guarda nada: lee un archivo y escribe en la salida estándar. No hay datos personales ni retención.

## 6. Seguridad

Sin cuentas, red ni secretos. Rol único: quien corre el programa; no hay políticas de acceso.
El programa solo lee el archivo que recibe y nunca escribe en disco.

## 7. La API

NO APLICA: es un programa de terminal sin API, sin interfaz gráfica y sin pantallas. La única salida es el JSON de bin/contador.mjs (ver arquitectura.md).

## 8. Diseño visual

NO APLICA: es un programa de terminal sin API, sin interfaz gráfica y sin pantallas. La única salida es el JSON de bin/contador.mjs (ver arquitectura.md).

## 9. Pantallas y estados

NO APLICA: es un programa de terminal sin API, sin interfaz gráfica y sin pantallas. La única salida es el JSON de bin/contador.mjs (ver arquitectura.md).

## 10. Requisitos

##### CON-001
CUANDO el texto es "hola mundo", un salto de línea LF y "adiós" EL SISTEMA DEBE devolver { palabras: 3, lineas: 2, caracteres: 16 }.

##### CON-002
CUANDO el texto está vacío EL SISTEMA DEBE devolver { palabras: 0, lineas: 0, caracteres: 0 }.

##### CON-003
CUANDO el archivo no existe EL SISTEMA DEBE escribir en stderr un mensaje que empieza con "contador:" y salir con código 3.

## 11. Preparar todo

Antes de la primera tarea, en la raíz del proyecto:
```bash
git rev-parse --git-dir >/dev/null 2>&1 || git init
node masterplan/plano/copiar.mjs
git add -A && git commit -m "Plano y configuración del proyecto" && git tag mp-T00
```
El `.gitignore` va antes de cualquier commit con código; si una tarea lo crea, esa tarea va primero.

## 12. Orden de construcción

3 tareas en 3 olas. Las de una misma ola no dependen entre sí; aun así, si construyes solo, hazlas en este orden.

### T01 · Base del proyecto
Ola 1 · módulo conteo · requisitos CON-002

**Hacer.** Crea .gitignore con node_modules/, .gitattributes con la línea "* text=auto eol=lf", package.json con "type": "module" y el script "test": "node --test", y un módulo conteo cuyo index.mjs exporta contar(texto) que por ahora devuelve { palabras: 0, lineas: 0, caracteres: 0 }, con una prueba de CON-002.
Archivos: `.gitignore`, `.gitattributes`, `package.json`, `src/modules/conteo/index.mjs`, `src/modules/conteo/conteo.test.mjs`

**Hecho cuando.**
- CUANDO se corre node --test EL SISTEMA DEBE pasar la prueba del texto vacío
- CUANDO se importa src/modules/conteo/index.mjs EL SISTEMA DEBE exponer la función contar

**Verificar** (cada comando debe salir 0):
```bash
node --test
node -e "import('./src/modules/conteo/index.mjs').then(m => { if (typeof m.contar !== 'function') process.exit(1) })"
```

**Checkpoint.**
```bash
git add -A && git commit -m "T01: base del proyecto" && git tag mp-T01
```
Punto de retorno si la siguiente tarea sale mal: el commit inicial.

### T02 · Contar palabras, líneas y caracteres
Ola 2 · depende de T01 · módulo conteo · requisitos CON-001, CON-002

**Hacer.** Implementa contar(texto): palabras = trozos separados por espacios en blanco (sin vacíos); lineas = cantidad de líneas, separadas por el carácter de salto de línea LF (un CRLF cuenta como un salto; un CR suelto no separa), 0 si el texto está vacío y una línea final sin salto también cuenta; caracteres = texto.length. Agrega la prueba de CON-001 (el texto es hola mundo, un salto LF y adiós).
Archivos: `src/modules/conteo/index.mjs`, `src/modules/conteo/conteo.test.mjs`

**Hecho cuando.**
- CUANDO el texto es "hola mundo", un salto LF y "adiós" EL SISTEMA DEBE devolver 3 palabras, 2 líneas y 16 caracteres
- CUANDO el texto está vacío EL SISTEMA DEBE devolver las tres cuentas en 0

**Verificar** (cada comando debe salir 0):
```bash
node --test
```

**Checkpoint.**
```bash
git add -A && git commit -m "T02: contar" && git tag mp-T02
```
Punto de retorno si la siguiente tarea sale mal: `mp-T01`.

### T03 · Programa de terminal
Ola 3 · depende de T02 · módulo conteo · requisitos CON-003

**Hacer.** Crea bin/contador.mjs: lee el archivo del primer argumento (utf8), imprime JSON.stringify(contar(texto)) y sale 0. Sin argumento: stderr "contador: falta el archivo" y sale 2. Archivo inexistente (ENOENT): stderr "contador: no existe <ruta>" y sale 3. Otros errores de lectura se dejan propagar (Non-Goal). Prueba los tres casos en cli.test.mjs con child_process.spawnSync; el caso exitoso usa un archivo temporal (fs.mkdtempSync en os.tmpdir()) con el texto hola mundo, un salto LF y adiós, y espera {"palabras":3,"lineas":2,"caracteres":16}.
Archivos: `bin/contador.mjs`, `src/modules/conteo/cli.test.mjs`

**Hecho cuando.**
- CUANDO se corre con un archivo que existe EL SISTEMA DEBE imprimir el JSON con las tres cuentas y salir 0
- CUANDO el archivo no existe EL SISTEMA DEBE escribir en stderr un mensaje que empieza con contador: y salir con código 3

**Verificar** (cada comando debe salir 0):
```bash
node --test
node bin/contador.mjs masterplan/datos.md
node masterplan/bin/masterplan.mjs salida 3 -- node bin/contador.mjs no-existe.txt
```

**Checkpoint.**
```bash
git add -A && git commit -m "T03: programa de terminal" && git tag mp-T03
```
Punto de retorno si la siguiente tarea sale mal: `mp-T02`.

## 13. Gate de cada ola

#### Gate rápido
- `node --test`
- `node bin/contador.mjs masterplan/datos.md`

Lint, typecheck y build: NO APLICA (JavaScript sin compilación ni dependencias); las pruebas (`node --test`) cubren el gate.

## 14. Cierre

El proyecto está terminado cuando:
- las 3 tareas tienen su tag `mp-<id>`;
- el gate de la última ola sale 0 sobre una copia limpia del repositorio: `node masterplan/bin/masterplan.mjs cierre` (clona a una carpeta temporal y corre ahí el gate rápido, sin cambiar de carpeta);
- el reporte final dice cuántas desviaciones y adivinanzas hubo. Con 0 y 0, el plano se sostuvo solo; si no, cada una es un arreglo del plano, no del código.
