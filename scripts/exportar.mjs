// Exportador de Masterplan a otras herramientas (Codex, Antigravity, Gemini CLI, Grok Build/Cursor,
// Hermes y cualquiera que lea AGENTS.md o .agents/skills). Deja el proyecto listo para seguir el
// mismo flujo sin el plugin de Claude Code:
//   AGENTS.md                  reglas y flujo (lo leen Codex, Antigravity, Grok Build, Cursor, Hermes)
//   GEMINI.md                  una línea con @AGENTS.md (Gemini CLI y Antigravity)
//   .agents/skills/<skill>/    skills, kits, agentes y comandos como skills estándar (name + description)
//   masterplan/bin/            el CLI sin dependencias, que hace cumplir las reglas en cualquier herramienta
// Lo propio de Claude Code (hooks, mod, /goal) no se exporta: en otras herramientas lo reemplazan
// los comandos del CLI corridos como pasos del flujo y en CI. Fuentes y fechas: docs/portabilidad.md.

import fs from 'node:fs'
import path from 'node:path'

const MARCA_INICIO = '<!-- masterplan:inicio -->'
const MARCA_FIN = '<!-- masterplan:fin -->'

function copiarDir(origen, destino, transformar) {
  fs.mkdirSync(destino, { recursive: true })
  for (const n of fs.readdirSync(origen, { withFileTypes: true })) {
    const o = path.join(origen, n.name), d = path.join(destino, n.name)
    if (n.isDirectory()) copiarDir(o, d, transformar)
    else if (/\.(md|json|ya?ml|txt)$/i.test(n.name)) fs.writeFileSync(d, transformar(fs.readFileSync(o, 'utf8'), n.name))
    else fs.copyFileSync(o, d)
  }
}

// Rutas del plugin → rutas dentro del proyecto exportado.
function adaptar(texto) {
  return texto
    .replace(/node "?\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/masterplan\.mjs"?/g, 'node masterplan/bin/masterplan.mjs')
    .replace(/\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\//g, 'masterplan/bin/')
    .replace(/\$\{CLAUDE_PLUGIN_ROOT\}\/skills\//g, '.agents/skills/')
    .replace(/\$\{CLAUDE_PLUGIN_ROOT\}\/commands\/([a-z-]+)\.md/g, '.agents/skills/mp-$1/SKILL.md')
    .replace(/\$\{CLAUDE_PLUGIN_ROOT\}\/agents\/([a-z-]+)\.md/g, '.agents/skills/agente-$1/SKILL.md')
    .replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, '.agents')
    .replace(/\$\{user_config\.voz\}/g, 'auto').replace(/\$\{user_config\.rigor\}/g, 'medio')
    .replace(/\$\{user_config\.contrato\}/g, 'avisar').replace(/\$\{user_config\.paralelo_max\}/g, '5')
}

function frontmatter(texto) {
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return { campos: {}, cuerpo: texto }
  const campos = {}
  const ls = m[1].split(/\r?\n/)
  for (let i = 0; i < ls.length; i++) {
    const k = ls[i].match(/^([A-Za-z-]+):\s*(.*)$/)
    if (!k) continue
    let v = k[2].trim()
    if (/^[>|]-?$/.test(v)) { const partes = []; while (i + 1 < ls.length && /^\s+/.test(ls[i + 1])) partes.push(ls[++i].trim()); v = partes.join(' ') }
    campos[k[1]] = v.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1')
  }
  return { campos, cuerpo: texto.slice(m[0].length) }
}

// Frontmatter estándar (agentskills.io): solo name y description, que es lo que todas leen.
function skillEstandar(nombre, descripcion, cuerpo) {
  const d = String(descripcion || nombre).replace(/\s+/g, ' ').trim().slice(0, 1024).replace(/"/g, "'")
  return `---\nname: ${nombre}\ndescription: "${d}"\n---\n\n${adaptar(cuerpo).trim()}\n`
}

function agentsMd(plugin, pr) {
  const reglas = fs.readFileSync(path.join(plugin, 'skills', 'masterplan', 'SKILL.md'), 'utf8')
  const bloque = reglas.match(/## Reglas que valen en cada turno[\s\S]*?(?=\n## )/)
  return `${MARCA_INICIO}
# Masterplan · cómo se trabaja en este proyecto

Este proyecto se construye con Masterplan${pr?.nombre ? ` (${pr.nombre})` : ''}: de la idea a producción por fases, con un plan de
trabajo verificable y bases técnicas desde la primera ola. Estas instrucciones valen para cualquier
herramienta (Codex, Antigravity, Gemini CLI, Grok Build, Cursor, Hermes, Claude Code).

## Empieza siempre así
1. Lee \`masterplan/proyecto.json\` (fase actual), \`masterplan/PLAN.md\` y el último archivo de \`masterplan/relevos/\`.
2. Corre \`node masterplan/bin/masterplan.mjs estado\` y sigue la fase que marca: el detalle de cada fase
   está en \`.agents/skills/masterplan/fases/<n>-<fase>.md\`. Léelo completo antes de actuar.
3. Sin \`masterplan/proyecto.json\`: sigue \`.agents/skills/mp-empezar/SKILL.md\`.

## Comandos que hacen cumplir las reglas (en esta herramienta no hay hooks de Masterplan)
- \`node masterplan/bin/masterplan.mjs validar\` antes de cerrar una fase (sale 1 si hay BLOCKER).
- \`node masterplan/bin/masterplan.mjs plan --escribir\` al cerrar cada fase u ola.
- \`node masterplan/bin/masterplan.mjs brief <id>\` para la instrucción de una tarea; toda instrucción que
  escribas para otro agente pasa antes por \`node masterplan/bin/masterplan.mjs instruccion revisar <archivo>\`.
- \`node masterplan/bin/masterplan.mjs modulo revisar\` y el gate de \`masterplan/plan/gate.md\` antes de dar
  una ola por terminada; guarda la salida del gate en \`masterplan/evidencia/ola-<n>.gate.txt\` con \`exit <código>\`.
- \`node masterplan/bin/masterplan.mjs ayuda\` lista todo.

## Skills
Las skills están en \`.agents/skills/\`. Cuando un documento cite \`masterplan:<nombre>\`, es la skill
\`<nombre>\` (los kits), \`agente-<nombre>\` (los agentes especialistas) o \`mp-<nombre>\` (los comandos).
Si tu herramienta no carga skills sola, abre el \`SKILL.md\` correspondiente y síguelo.

${bloque ? adaptar(bloque[0]).trim() : ''}

## Lo que siempre decide la persona
Publicar a producción, cobrar, enviar mensajes a terceros, borrar datos, crear cuentas o llaves,
gastar dinero nuevo, rotar secretos y hacer push forzado. Los secretos van en \`.env\`, escritos por la
persona; nunca en el chat ni en el código.
${MARCA_FIN}
`
}

export function exportar({ plugin, raiz, mp, herramientas }) {
  const creados = []
  const anota = p => creados.push(path.relative(raiz, p).split(path.sep).join('/'))
  const quiere = h => herramientas.includes('todas') || herramientas.includes(h)
  let pr = null
  try { pr = JSON.parse(fs.readFileSync(path.join(mp, 'proyecto.json'), 'utf8')) } catch {}

  // 1. CLI portable
  const bin = path.join(mp, 'bin')
  fs.mkdirSync(bin, { recursive: true })
  for (const f of ['masterplan.mjs', 'contrato.mjs', 'errores.mjs', 'versiones.mjs', 'plano.mjs']) { fs.copyFileSync(path.join(plugin, 'scripts', f), path.join(bin, f)); anota(path.join(bin, f)) }
  // Fuera del plugin, el CLI busca skills, plantillas y kits en .agents/ (ver PLUGIN en masterplan.mjs).

  // 2. Skills estándar
  const skills = path.join(raiz, '.agents', 'skills')
  for (const n of fs.readdirSync(path.join(plugin, 'skills'), { withFileTypes: true }).filter(d => d.isDirectory())) {
    const dest = path.join(skills, n.name)
    copiarDir(path.join(plugin, 'skills', n.name), dest, (t, nombre) => {
      if (nombre !== 'SKILL.md') return adaptar(t)
      const { campos, cuerpo } = frontmatter(t)
      return skillEstandar(n.name, campos.description, cuerpo)
    })
    anota(path.join(dest, 'SKILL.md'))
  }
  for (const [carpeta, prefijo] of [['agents', 'agente-'], ['commands', 'mp-']]) {
    for (const f of fs.readdirSync(path.join(plugin, carpeta)).filter(x => x.endsWith('.md'))) {
      const { campos, cuerpo } = frontmatter(fs.readFileSync(path.join(plugin, carpeta, f), 'utf8'))
      const nombre = prefijo + f.replace(/\.md$/, '')
      const extra = carpeta === 'commands' && campos['argument-hint'] ? `\n\nArgumentos: ${campos['argument-hint']}. Donde diga $ARGUMENTS, usa lo que pidió la persona.` : ''
      const p = path.join(skills, nombre, 'SKILL.md')
      fs.mkdirSync(path.dirname(p), { recursive: true })
      fs.writeFileSync(p, skillEstandar(nombre, (campos.description || nombre).replace(/[.\s]*$/, '.') + extra, cuerpo))
      anota(p)
    }
  }

  // 3. AGENTS.md (respeta lo que ya tenga el proyecto: solo reemplaza el bloque de Masterplan)
  const rutaAgents = path.join(raiz, 'AGENTS.md')
  const bloque = agentsMd(plugin, pr)
  let actual = fs.existsSync(rutaAgents) ? fs.readFileSync(rutaAgents, 'utf8') : ''
  if (actual.includes(MARCA_INICIO)) actual = actual.replace(new RegExp(`${MARCA_INICIO}[\\s\\S]*?${MARCA_FIN}\\n?`), bloque)
  else actual = actual ? `${actual.trimEnd()}\n\n${bloque}` : bloque
  fs.writeFileSync(rutaAgents, actual); anota(rutaAgents)

  // 4. GEMINI.md: Gemini CLI y Antigravity lo leen nativo; importa AGENTS.md.
  if (quiere('gemini') || quiere('antigravity')) {
    const g = path.join(raiz, 'GEMINI.md')
    if (!fs.existsSync(g)) { fs.writeFileSync(g, '@AGENTS.md\n'); anota(g) }
    else if (!fs.readFileSync(g, 'utf8').includes('@AGENTS.md')) { fs.appendFileSync(g, '\n@AGENTS.md\n'); anota(g) }
  }
  return { creados, agentsBytes: Buffer.byteLength(actual) }
}
