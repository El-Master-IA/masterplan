#!/usr/bin/env node
// Copia masterplan/plano/proyecto/ a la raíz del proyecto sin reemplazar archivos que ya existen.
// Igual en Windows, macOS y Linux. Se puede correr varias veces sin romper nada.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const origen = path.join(path.dirname(fileURLToPath(import.meta.url)), 'proyecto')
const destino = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd()
let copiados = 0, saltados = 0
const copiar = (de, a) => {
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    const o = path.join(de, e.name), d = path.join(a, e.name)
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copiar(o, d) }
    else if (fs.existsSync(d)) saltados++
    else { fs.copyFileSync(o, d); copiados++ }
  }
}
copiar(origen, destino)
console.log(`✓ ${copiados} copiados · ${saltados} ya existían (no se tocaron)`)
