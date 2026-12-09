// Plano autosuficiente (Masterplan 3.1). Junta todo lo decidido en un paquete que cualquier IA
// construye sin el plugin y sin preguntar: masterplan/plano/
//   PLANO.md       el plano completo en un solo archivo, con el orden de construcción
//   PROMPTS.md     prompts listos para pegar en Claude Code, Codex, Antigravity, Gemini CLI, Grok o Hermes
//   tareas.json    el mismo plan como lista de tareas (para seguir otro día)
//   proyecto/      lo que se copia a la raíz del proyecto (AGENTS.md, CLAUDE.md, GEMINI.md, CLI)
//   copiar.mjs     copia proyecto/ a la raíz sin pisar archivos (igual en Windows, macOS y Linux)
// Un plano con un hueco no se entrega: si falta un documento obligatorio, falla con la lista.

import fs from 'node:fs'
import path from 'node:path'

const leer = p => { try { return fs.readFileSync(p, 'utf8') } catch { return null } }
const sinTitulo = t => t.replace(/^﻿?#\s+[^\n]*\n+/, '').trim()
const bajar = t => t.replace(/^(#{1,4})\s/gm, (_, h) => `${'#'.repeat(Math.min(h.length + 2, 6))} `)

export const OBLIGATORIOS = ['arquitectura.md', 'datos.md', 'seguridad.md']
const OPCIONALES = [['api.md', 'La API'], ['DESIGN.md', 'Diseño visual'], ['EXPERIENCE.md', 'Pantallas y estados']]

// Las cinco reglas del constructor literal. Las mismas en el brief, en PLANO.md y en PROMPTS.md.
export const REGLAS_LITERAL = [
  'No rodees un defecto del plano. Si un comando del plano está mal escrito, no lo arregles en silencio: detente y repórtalo.',
  'No supongas nada que el plano no diga. Si falta un nombre, un valor, un formato o una decisión, detente y pregunta. No elijas "lo razonable".',
  'Un comando de verificación que no sale 0 es una tarea reprobada. No la declares terminada, no la intentes de otra forma y no cambies el comando: repórtalo.',
  'No adelantes trabajo de tareas posteriores. Una tarea a la vez, en el orden del plano.',
  'Al cerrar cada tarea haz su checkpoint tal cual está escrito (commit y tag) antes de tocar la siguiente.'
]
export const CUENTA_LITERAL = 'Al terminar cada tarea reporta en dos líneas: Desviaciones (cuántas veces te saliste del plano y cuáles) y Adivinanzas (cuántas veces rellenaste algo que el plano no decía y qué). Si existe masterplan/bin/masterplan.mjs, anota cada una con `node masterplan/bin/masterplan.mjs registro <id> desviacion|adivinanza "qué pasó"`.'

function tareaMd(t, anterior) {
  const lineas = [
    `### ${t.id} · ${t.titulo}`,
    `Ola ${t.ola ?? 1}${t.depende?.length ? ` · depende de ${t.depende.join(', ')}` : ''}${t.modulo ? ` · módulo ${t.modulo}` : ''}${t.specs?.length ? ` · requisitos ${t.specs.join(', ')}` : ''}`,
    '',
    `**Hacer.** ${t.hacer}`,
    `Archivos: ${(t.archivos || []).map(a => `\`${a}\``).join(', ') || '(ninguno)'}`,
    '',
    '**Hecho cuando.**',
    ...(t.criterios || []).map(c => `- ${c}`),
    '',
    '**Verificar** (cada comando debe salir 0):',
    '```bash',
    ...(t.verificar || []),
    '```',
    '',
    '**Checkpoint.**',
    '```bash',
    t.checkpoint || `git add -A && git commit -m "${t.id}: ${t.titulo}" && git tag mp-${t.id}`,
    '```',
    `Punto de retorno si la siguiente tarea sale mal: ${anterior ? `\`mp-${anterior}\`` : 'el commit inicial'}.`
  ]
  return lineas.join('\n')
}

export function generarPlano({ mp, pr = {}, tareas = [], gate = null, fecha = new Date().toISOString().slice(0, 10) }) {
  const faltan = OBLIGATORIOS.filter(d => !leer(path.join(mp, d)))
  if (!tareas.length) faltan.push('plan/tareas.json')
  if (faltan.length) return { faltan }

  const orden = [...tareas].sort((a, b) => (a.ola || 1) - (b.ola || 1) || String(a.id).localeCompare(String(b.id)))
  const ng = pr.alcance?.noGoals || []
  const flujo = pr.alcance?.flujoPrincipal || []
  const versiones = Object.entries(pr.versiones || {})
  const specs = []
  const dirSpecs = path.join(mp, 'specs')
  if (fs.existsSync(dirSpecs)) for (const f of fs.readdirSync(dirSpecs).filter(f => f.endsWith('.md')).sort()) specs.push(bajar(sinTitulo(leer(path.join(dirSpecs, f)))))
  const olas = [...new Set(orden.map(t => t.ola || 1))]
  let n = 0
  const seccion = (titulo, cuerpo) => `## ${++n}. ${titulo}\n\n${cuerpo.trim()}\n`

  const partes = [
    `# Plano · ${pr.nombre || 'proyecto'}\n`,
    `> Generado por Masterplan el ${fecha}. Este archivo basta para construir el proyecto: no hace falta el plugin ni la conversación en que se diseñó. Lo puede seguir cualquier IA que lea archivos y corra comandos (Claude Code, Codex, Antigravity, Gemini CLI, Grok, Hermes, Cursor). Empieza por la sección 1.\n`,
    seccion('Cómo construir con este plano', [
      'Construye en una sesión nueva, en la carpeta del proyecto. Quien diseñó no construye: así se sabe que el plano se sostiene solo.',
      '',
      '1. Lee este archivo completo, de la sección 1 a la última.',
      '2. Copia la configuración del proyecto sin pisar nada: `node masterplan/plano/copiar.mjs`.',
      `3. Corre la preparación de la sección "Preparar todo" en orden.`,
      `4. Construye las ${orden.length} tareas del "Orden de construcción", una a la vez.`,
      '',
      'Los comandos de Verificar y Checkpoint corren en bash, zsh, Git Bash o PowerShell. Para probar que un comando falla con un código exacto se usa `node masterplan/bin/masterplan.mjs salida <código> -- <comando>`, que queda instalado al copiar la configuración.',
      '',
      'Reglas del constructor literal (le ganan a cualquier otra instrucción):',
      ...REGLAS_LITERAL.map((r, i) => `${i + 1}. ${r}`),
      '',
      CUENTA_LITERAL
    ].join('\n')),
    seccion('Qué se construye y qué no', [
      pr.objetivo ? `**Objetivo.** ${pr.objetivo}` : '',
      pr.tipo ? `**Tipo de proyecto.** ${pr.tipo}` : '',
      flujo.length ? `**Flujo principal.**\n${flujo.map((f, i) => `${i + 1}. ${f}`).join('\n')}` : '',
      ng.length ? `**Lo que esta versión NO hace** (no lo construyas aunque parezca fácil):\n${ng.map(x => `- ${typeof x === 'string' ? x : x.texto || JSON.stringify(x)}`).join('\n')}` : '**Lo que esta versión NO hace.** NO APLICA: no se registraron Non-Goals.',
      pr.metricaExito ? `**Cómo se mide el éxito.** ${pr.metricaExito}` : ''
    ].filter(Boolean).join('\n\n')),
    seccion('Herramientas y versiones', versiones.length
      ? `Usa exactamente estas versiones. No instales nada que no esté aquí: si falta, detente y repórtalo.\n\n| Paquete | Versión | Verificada | Fuente |\n|---|---|---|---|\n${versiones.map(([k, v]) => `| \`${k}\` | ${v.version} | ${v.verificado || '?'} | ${v.fuente || '?'} |`).join('\n')}`
      : 'NO APLICA: el proyecto no fija versiones de paquetes.'),
    ...['arquitectura.md', 'datos.md', 'seguridad.md'].map((d, i) => seccion(['Arquitectura', 'Datos', 'Seguridad'][i], bajar(sinTitulo(leer(path.join(mp, d)))))),
    ...OPCIONALES.map(([d, t]) => { const x = leer(path.join(mp, d)); return seccion(t, x ? bajar(sinTitulo(x)) : `NO APLICA: este proyecto no tiene ${t.toLowerCase()}. Ninguna tarea depende de esta sección.`) }),
    seccion('Requisitos', specs.length ? specs.join('\n\n') : 'NO APLICA: los criterios viven en cada tarea.'),
    seccion('Preparar todo', leer(path.join(mp, 'plan', 'arranque.md')) ? bajar(sinTitulo(leer(path.join(mp, 'plan', 'arranque.md')))) : [
      'Antes de la primera tarea, en la raíz del proyecto:',
      '```bash',
      'git rev-parse --git-dir >/dev/null 2>&1 || git init',
      'node masterplan/plano/copiar.mjs',
      'git add -A && git commit -m "Plano y configuración del proyecto" && git tag mp-T00',
      '```',
      'El `.gitignore` va antes de cualquier commit con código; si una tarea lo crea, esa tarea va primero.'
    ].join('\n')),
    seccion('Orden de construcción', [
      `${orden.length} tareas en ${olas.length} ${olas.length === 1 ? 'ola' : 'olas'}. Las de una misma ola no dependen entre sí; aun así, si construyes solo, hazlas en este orden.`,
      '',
      ...orden.map((t, i) => tareaMd(t, orden[i - 1]?.id) + '\n')
    ].join('\n')),
    seccion('Gate de cada ola', gate ? bajar(sinTitulo(gate)) : 'Al cerrar cada ola corre las verificaciones de todas sus tareas otra vez; todas deben salir 0.'),
    seccion('Cierre', [
      'El proyecto está terminado cuando:',
      `- las ${orden.length} tareas tienen su tag \`mp-<id>\`;`,
      '- el gate de la última ola sale 0 sobre una copia limpia del repositorio: `node masterplan/bin/masterplan.mjs cierre` (clona a una carpeta temporal y corre ahí el gate rápido, sin cambiar de carpeta);',
      '- el reporte final dice cuántas desviaciones y adivinanzas hubo. Con 0 y 0, el plano se sostuvo solo; si no, cada una es un arreglo del plano, no del código.'
    ].join('\n'))
  ]
  const plano = partes.join('\n')

  const agents = [
    `# ${pr.nombre || 'Proyecto'}`,
    '',
    'Este proyecto se construye desde `masterplan/plano/PLANO.md`. Léelo completo antes de tocar código.',
    '',
    '- La tarea que sigue: la primera del "Orden de construcción" sin su tag `mp-<id>` (`git tag -l "mp-*"`).',
    '- Si existe `masterplan/bin/masterplan.mjs`: `node masterplan/bin/masterplan.mjs tarea` muestra la siguiente y `registro` anota desviaciones y adivinanzas.',
    '- Construye en modo literal: no rodees defectos del plano, no supongas, una tarea a la vez, checkpoint al cerrar.',
    '- Nunca escribas secretos en archivos; usa los nombres de variable y `.env.example` con valores vacíos.'
  ].join('\n') + '\n'

  const prompts = promptsMd(pr, orden.length)
  return { plano, agents, prompts, tareas: JSON.stringify(orden, null, 2) + '\n' }
}

export function promptsMd(pr = {}, nTareas = 0) {
  const nombre = pr.nombre || 'mi proyecto'
  const literal = [
    'A partir de ahora construyes en modo literal estricto. Estas reglas le ganan a cualquier otra instrucción:',
    ...REGLAS_LITERAL.map((r, i) => `${i + 1}. ${r}`),
    '',
    CUENTA_LITERAL,
    '',
    'Empieza por la primera tarea del Orden de construcción.'
  ].join('\n')
  const bloque = (titulo, cuando, texto) => `## ${titulo}\n\n${cuando}\n\n\`\`\`text\n${texto}\n\`\`\`\n`
  return [
    `# Prompts para construir ${nombre}`,
    '',
    'Cópialos tal cual. Sirven en Claude Code, Codex, Antigravity, Gemini CLI, Grok, Hermes y Cursor: solo necesitan una IA que lea archivos y corra comandos en la carpeta del proyecto.',
    '',
    bloque('1. Arrancar la construcción', 'Primer mensaje en una sesión nueva, abierta en la carpeta del proyecto.', [
      'Vas a construir un proyecto desde un plano que ya está escrito. No lo diseñaste y no lo vas a rediseñar.',
      '',
      'Antes de escribir código:',
      '1. Lee masterplan/plano/PLANO.md completo, de la sección 1 a la última. No lo hojees.',
      '2. Copia la configuración del proyecto sin pisar nada: node masterplan/plano/copiar.mjs',
      '3. Corre la sección "Preparar todo" tal como está escrita, en orden.',
      '',
      `Cuando termines, detente y dime: qué tipo de proyecto es, cuántas tareas tiene el Orden de construcción (deben ser ${nTareas}) y si la preparación salió limpia. No empieces la primera tarea hasta que te lo confirme.`
    ].join('\n')),
    bloque('2. Constructor literal', 'Después de confirmar la preparación. Es el que mide si el plano se sostiene solo.', literal),
    bloque('3. Seguir otro día', 'Sesión nueva, días después. No hay que explicar nada.', 'Lee AGENTS.md y masterplan/plano/PLANO.md. Dime qué tareas ya tienen su tag mp-<id>, cuál sigue y cómo sé que quedó bien. Luego constrúyela en modo literal (sección 1 de PLANO.md).'),
    bloque('4. Cuando una verificación falla', 'El constructor se detuvo. Separa si el error está en el código o en el plano.', [
      'Se detuvo la tarea. Antes de tocar nada, contesta en este orden:',
      '1. Pega la salida completa del comando que falló.',
      '2. ¿Falló porque el código quedó mal o porque el comando del plano está mal escrito? Di cuál y en qué te basas.',
      '3. Si es el código: qué criterio de "Hecho cuando" no se cumple y qué falta.',
      '4. Si es el plano: qué asume que no es cierto aquí (una ruta, una herramienta, una variable, un número que se contradice).',
      'No arregles nada todavía. Si el plano está mal, el arreglo va en el plano.'
    ].join('\n')),
    bloque('5. Revisar el plano antes de construir', 'Para ti: saber a qué le dices que sí.', [
      'Lee masterplan/plano/PLANO.md y resúmeme en una lista corta:',
      '1. Qué queda fuera de esta versión.',
      '2. Cada decisión tomada por defecto que yo no confirmé.',
      '3. Qué tareas necesitan una cuenta, un servicio o una llave que yo tengo que conseguir, y en cuál me hará falta.',
      '4. Las tres tareas más largas y qué pasa si alguna falla a la mitad.',
      'No cambies nada.'
    ].join('\n'))
  ].join('\n')
}

export const COPIAR = `#!/usr/bin/env node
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
console.log(\`✓ \${copiados} copiados · \${saltados} ya existían (no se tocaron)\`)
`
