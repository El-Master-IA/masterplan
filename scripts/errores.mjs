// Errores conocidos del plano (Masterplan 3.1). Cada regla es un fallo que hizo tropezar a un
// constructor sin contexto: el plano se veía completo y aun así no se podía seguir al pie de la letra.
// Las usa `masterplan.mjs validar`. Solo leen; no cambian nada.
//
// PL-01 Conteos que no cuadran ("8 tareas" cuando hay 9).
// PL-02 Un mismo dato con dos valores (puerto distinto en dos documentos).
// PL-03 Prueba que espera un error sin pedir el código exacto, o con una forma que se corta con set -e.
// PL-04 .gitignore creado después del primer commit (o nunca).
// PL-05 Documento marcado NO APLICA del que depende una tarea.
// PL-06 Verificación que pide algo que solo deja el checkpoint (árbol limpio, archivo ya en git).
// PL-07 Verificación que solo comprueba que un archivo existe.
// PL-08 Una tarea crea un archivo que .gitignore ignora.
// PL-09 Un comando o la métrica de éxito usan un archivo que no existe y ninguna tarea crea.
// PL-10 Sin .gitattributes: los saltos de línea cambian entre Windows y macOS/Linux, y con ellos los conteos.

import fs from 'node:fs'
import path from 'node:path'

const leer = p => { try { return fs.readFileSync(p, 'utf8') } catch { return '' } }

function mds(dir, salida = []) {
  let ents = []
  try { ents = fs.readdirSync(dir, { withFileTypes: true }) } catch { return salida }
  for (const e of ents) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (!['evidencia', 'cambios', 'plano', 'olas'].includes(e.name)) mds(p, salida) }
    else if (e.name.endsWith('.md')) salida.push(p)
  }
  return salida
}

const NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }
const numero = s => /^\d+$/.test(s) ? Number(s) : NUM[s.toLowerCase()]

// Forma segura con set -e: rc=0; cmd || rc=$?; test "$rc" -eq N
// (no "status": en zsh es de solo lectura y el control de permisos de algunas IA la bloquea).
const FORMA_SEGURA = /\b([a-z_][a-z0-9_]*)=0;.*\|\|\s*\1=\$\?;\s*test\s+"?\$\1"?\s+-eq\s+\d+/
export const SUGERENCIA_ERROR = 'node masterplan/bin/masterplan.mjs salida <código> -- <comando>'
const SALIDA = /masterplan\.mjs"?\s+salida\s+\d+\s+--\s/

export function revisarErrores({ raiz, mp, pr = {}, tareas = [] }) {
  const h = []
  const add = (sev, donde, codigo, texto) => h.push({ sev, donde, texto: `${codigo}: ${texto}` })
  const rel = p => path.relative(raiz, p).split(path.sep).join('/')
  const docs = mds(mp)
  const ts = Array.isArray(tareas) ? tareas : []
  const dT = id => `masterplan/plan/tareas.json › ${id}`

  // PL-01 · conteos escritos contra lo que hay de verdad
  const reales = { tareas: ts.length, modulos: (pr.modulos || []).length }
  const sqlTablas = docs.map(leer).join('\n').match(/create\s+table\s+(if\s+not\s+exists\s+)?[\w."]+/gi)
  if (sqlTablas) reales.tablas = new Set(sqlTablas.map(s => s.toLowerCase().split(/\s+/).pop())).size
  const reConteo = /\b(\d{1,3}|una?|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+(tareas|m[oó]dulos|tablas)\b/gi
  for (const f of docs) leer(f).split(/\r?\n/).forEach((l, i) => {
    for (const m of l.matchAll(reConteo)) {
      const clave = m[2].toLowerCase().replace('ó', 'o')
      const real = reales[clave], dicho = numero(m[1])
      if (real === undefined || dicho === undefined || real === 0 || dicho === real) continue
      if (/\b(al menos|máximo|maximo|hasta|cada|por|de \d+ a)\b/i.test(l.slice(Math.max(0, m.index - 14), m.index))) continue
      add('MAJOR', `${rel(f)}:${i + 1}`, 'PL-01', `dice "${m[0]}" y hay ${real}. Cuenta en vez de escribir el número de memoria`)
    }
  })

  // PL-02 · el puerto local tiene un solo valor en todo el plano
  const puertos = new Map()
  const anotarPuerto = (v, donde) => { if (!puertos.has(v)) puertos.set(v, donde) }
  for (const f of docs) leer(f).split(/\r?\n/).forEach((l, i) => {
    for (const m of l.matchAll(/(?:localhost|127\.0\.0\.1):(\d{4,5})\b/g)) anotarPuerto(m[1], `${rel(f)}:${i + 1}`)
  })
  for (const t of ts) for (const c of t.verificar || []) for (const m of String(c).matchAll(/(?:localhost|127\.0\.0\.1):(\d{4,5})\b/g)) anotarPuerto(m[1], dT(t.id))
  if (puertos.size > 1) add('MAJOR', [...puertos.values()][1], 'PL-02', `el plano usa ${puertos.size} puertos locales distintos (${[...puertos.keys()].join(', ')}); define uno en arquitectura.md y cítalo`)

  // PL-03, PL-06, PL-07 · comandos de verificación
  for (const t of ts) for (const c0 of t.verificar || []) {
    const c = String(c0)
    if (/\bstatus=/.test(c)) add('MAJOR', dT(t.id), 'PL-03', `"${c.slice(0, 70)}" usa la variable status, que es de solo lectura en zsh. Usa: ${SUGERENCIA_ERROR}`)
    if (FORMA_SEGURA.test(c) || SALIDA.test(c)) continue
    if (/(^|[;&|]\s*)!\s+\S/.test(c) || /\|\|\s*true\b/.test(c) || /;\s*test\s+\$\?\s+-(ne|eq)\b/.test(c) || /;\s*\[\s+\$\?\s+-(ne|eq)\b/.test(c))
      add('MAJOR', dT(t.id), 'PL-03', `"${c.slice(0, 70)}" espera un error sin el código exacto o se corta con set -e. Usa: ${SUGERENCIA_ERROR}`)
    if (/git\s+status\s+--porcelain/.test(c) || /git\s+diff\s+(--cached\s+)?--quiet/.test(c) || /git\s+ls-files\s+--error-unmatch/.test(c))
      add('MAJOR', dT(t.id), 'PL-06', `"${c.slice(0, 70)}" pide algo que solo existe después del checkpoint; la verificación corre antes del commit`)
    if (/^\s*(test\s+-[efd]|\[\s+-[efd]|ls)\s+\S+\s*\]?\s*$/.test(c))
      add('MINOR', dT(t.id), 'PL-07', `"${c}" solo prueba que el archivo existe; corre algo que use lo que se construyó`)
  }

  // PL-04 · .gitignore antes del primer commit
  if (ts.length && (pr.fase ?? 5) >= 5) {
    const orden = [...ts].sort((a, b) => (a.ola || 1) - (b.ola || 1))
    const primerCommit = orden.find(t => /git\s+commit/.test(t.checkpoint || ''))
    const conIgnore = orden.find(t => (t.archivos || []).some(a => path.basename(a) === '.gitignore'))
    const yaHay = fs.existsSync(path.join(raiz, '.gitignore'))
    if (!conIgnore && !yaHay) add('MAJOR', 'masterplan/plan/tareas.json', 'PL-04', 'ninguna tarea crea .gitignore y el proyecto no lo tiene: el primer commit guardará lo que debía ignorarse')
    else if (conIgnore && primerCommit && !yaHay && (conIgnore.ola || 1) > (primerCommit.ola || 1))
      add('MAJOR', dT(conIgnore.id), 'PL-04', `crea .gitignore en la ola ${conIgnore.ola}, pero ${primerCommit.id} ya hace commit en la ola ${primerCommit.ola}`)
  }

  // PL-05 · documentos NO APLICA de los que depende una tarea
  for (const f of docs) {
    const cabeza = leer(f).split(/\r?\n/).slice(0, 6).join('\n')
    if (!/NO APLICA/.test(cabeza)) continue
    const nombre = path.basename(f)
    for (const t of ts) if (`${t.hacer || ''} ${(t.archivos || []).join(' ')}`.includes(nombre))
      add('MAJOR', dT(t.id), 'PL-05', `depende de ${rel(f)}, que está marcado NO APLICA: el constructor tendría que inventar su contenido`)
  }

  // PL-08 · archivos de tareas que .gitignore ignora
  const ign = leer(path.join(raiz, '.gitignore')).split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#') && !s.startsWith('!'))
  if (ign.length) {
    const aRe = p => {
      const dir = p.endsWith('/')
      const s = p.replace(/^\//, '').replace(/\/$/, '').replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')
      return new RegExp('(^|/)' + s + (dir ? '/' : '($|/)'))
    }
    const re = ign.map(aRe)
    for (const t of ts) for (const a of t.archivos || []) {
      const r = String(a).replace(/\\/g, '/')
      if (re.some(x => x.test(r))) add('MAJOR', dT(t.id), 'PL-08', `${a} está en .gitignore: el checkpoint no lo guardará`)
    }
  }
  // PL-10 · saltos de línea fijos en el repositorio
  if (ts.length && (pr.fase ?? 5) >= 5 && !fs.existsSync(path.join(raiz, '.gitattributes')) && !ts.some(t => (t.archivos || []).some(a => path.basename(String(a)) === '.gitattributes')))
    add('MINOR', 'masterplan/plan/tareas.json', 'PL-10', 'ninguna tarea crea .gitattributes (por ejemplo "* text=auto eol=lf"): al clonar en Windows los saltos de línea cambian y con ellos conteos, hashes y comparaciones de texto')

  // PL-09 · archivos que un comando da por existentes
  const creados = new Set(ts.flatMap(t => (t.archivos || []).map(a => String(a).split('\\').join('/'))))
  const revisarArchivo = (cmd, donde) => {
    if (FORMA_SEGURA.test(cmd) || SALIDA.test(cmd)) return // la prueba de un error usa a propósito un archivo que no existe
    for (const m of String(cmd).matchAll(/(?:^|\s)((?:\.\/)?[\w][\w./-]*\.(?:md|json|txt|csv|ya?ml|html))(?=\s|$|["'`])/g)) {
      const r = m[1].replace(/^\.\//, '')
      if (!creados.has(r) && !fs.existsSync(path.join(raiz, r)) && !r.startsWith('masterplan/plano/'))
        add('MAJOR', donde, 'PL-09', `usa ${r}, que no existe y ninguna tarea crea`)
    }
  }
  for (const t of ts) for (const c of t.verificar || []) revisarArchivo(c, dT(t.id))
  if (pr.metricaExito) revisarArchivo(pr.metricaExito, 'masterplan/proyecto.json › metricaExito')
  return h
}
