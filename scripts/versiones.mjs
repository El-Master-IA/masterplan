// Puesta al día de versiones (Masterplan 3.1): vuelve a consultar el registro oficial de cada
// paquete de proyecto.json.versiones y dice qué cambió, qué salto es (mayor, menor, parche) y qué
// está deprecado. Con --aplicar escribe las versiones nuevas que no rompen (menor y parche) en
// proyecto.json y en los documentos del plano; las mayores solo con --incluir-mayores.
// Registros: npm (registry.npmjs.org), PyPI (pypi.org) y crates.io. Otro origen: "sin verificar".
// MP_REGISTRO_NPM / MP_REGISTRO_PYPI / MP_REGISTRO_CRATES cambian la base (pruebas sin red).

import fs from 'node:fs'
import path from 'node:path'

const BASE = {
  npm: process.env.MP_REGISTRO_NPM || 'https://registry.npmjs.org',
  pypi: process.env.MP_REGISTRO_PYPI || 'https://pypi.org',
  crates: process.env.MP_REGISTRO_CRATES || 'https://crates.io'
}

export function registroDe(nombre, fuente = '') {
  if (/pypi\.org/.test(fuente)) return 'pypi'
  if (/crates\.io/.test(fuente)) return 'crates'
  if (/npmjs|npm\.im|^$/.test(fuente) || nombre.startsWith('@')) return 'npm'
  return null
}

const limpia = v => String(v || '').trim().replace(/^[~^=v]+/, '')
export function salto(antes, ahora) {
  const a = limpia(antes).split(/[.-]/).map(Number), b = limpia(ahora).split(/[.-]/).map(Number)
  if (limpia(antes) === limpia(ahora)) return 'igual'
  if ([a[0], b[0]].some(Number.isNaN)) return 'desconocido'
  // En 0.x un cambio de menor también rompe (semver).
  if (b[0] !== a[0] || (a[0] === 0 && b[1] !== a[1])) return 'mayor'
  if (b[1] !== a[1]) return 'menor'
  return 'parche'
}

async function consultar(reg, nombre) {
  const r = { npm: `${BASE.npm}/${nombre.replace('/', '%2f')}`, pypi: `${BASE.pypi}/pypi/${nombre}/json`, crates: `${BASE.crates}/api/v1/crates/${nombre}` }[reg]
  const res = await fetch(r, { headers: { accept: 'application/json', 'user-agent': 'masterplan-cli' }, signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const j = await res.json()
  if (reg === 'npm') {
    const v = j['dist-tags']?.latest
    return { version: v, deprecado: j.versions?.[v]?.deprecated || null, fecha: j.time?.[v]?.slice(0, 10) || null, fuente: `https://www.npmjs.com/package/${nombre}` }
  }
  if (reg === 'pypi') return { version: j.info?.version, deprecado: j.info?.yanked ? 'yanked' : null, fecha: j.urls?.[0]?.upload_time?.slice(0, 10) || null, fuente: `https://pypi.org/project/${nombre}/` }
  const c = j.crate || {}
  return { version: c.max_stable_version || c.newest_version, deprecado: null, fecha: c.updated_at?.slice(0, 10) || null, fuente: `https://crates.io/crates/${nombre}` }
}

export async function revisarVersiones(versiones = {}) {
  const filas = []
  await Promise.all(Object.entries(versiones).map(async ([nombre, d]) => {
    const reg = registroDe(nombre, d?.fuente)
    const fila = { nombre, plano: d?.version, registro: reg }
    if (!reg) Object.assign(fila, { estado: 'sin verificar', nota: `origen no soportado: ${d?.fuente || '?'}` })
    else try {
      const r = await consultar(reg, nombre)
      Object.assign(fila, { actual: r.version, salto: salto(d?.version, r.version), deprecado: r.deprecado, fecha: r.fecha, fuente: r.fuente, estado: 'ok' })
    } catch (e) { Object.assign(fila, { estado: 'sin verificar', nota: e.message }) }
    filas.push(fila)
  }))
  return filas.sort((a, b) => a.nombre.localeCompare(b.nombre))
}

// Reemplaza "<paquete>@<vieja>" y "<paquete> <vieja>" en los Markdown del plano y en tareas.json.
export function aplicarEnDocumentos(mp, cambios) {
  const tocados = []
  const recorrer = dir => {
    let ents = []
    try { ents = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const e of ents) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) { if (!['evidencia', 'relevos', 'auditorias'].includes(e.name)) recorrer(p) }
      else if (/\.(md|json)$/.test(e.name) && e.name !== 'proyecto.json') {
        let t = fs.readFileSync(p, 'utf8'); const antes = t
        for (const c of cambios) {
          const n = c.nombre.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), v = limpia(c.plano).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          t = t.replace(new RegExp(`(${n}[@ ]\\^?~?v?)${v}\\b`, 'g'), `$1${c.actual}`)
        }
        if (t !== antes) { fs.writeFileSync(p, t); tocados.push(p) }
      }
    }
  }
  recorrer(mp)
  return tocados
}
