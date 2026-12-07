# Arquitectura

Programa de terminal en Node.js 20 o superior, sin dependencias externas. Pruebas con el
corredor integrado (`node --test`).

| Capa | Archivo | Qué hace |
|---|---|---|
| Lógica | `src/modules/conteo/index.mjs` | `contar(texto)` devuelve `{ palabras, lineas, caracteres }` |
| Entrada | `bin/contador.mjs` | Lee el archivo del primer argumento, llama a `contar` e imprime el JSON |

Códigos de salida de `bin/contador.mjs`: 0 si contó, 2 si falta el argumento, 3 si el archivo no existe.
Los mensajes de error van a la salida de errores (stderr) y empiezan con `contador:`.

Costo: 0 a 1× y a 10× (corre en la máquina de quien lo usa).
