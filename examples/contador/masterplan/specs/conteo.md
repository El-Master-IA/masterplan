# Conteo

### CON-001
CUANDO el texto es "hola mundo", un salto de línea LF y "adiós" EL SISTEMA DEBE devolver { palabras: 3, lineas: 2, caracteres: 16 }.

### CON-002
CUANDO el texto está vacío EL SISTEMA DEBE devolver { palabras: 0, lineas: 0, caracteres: 0 }.

### CON-003
CUANDO el archivo no existe EL SISTEMA DEBE escribir en stderr un mensaje que empieza con "contador:" y salir con código 3.
