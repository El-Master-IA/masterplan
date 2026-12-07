#!/usr/bin/env node
// Meta de ola (hook Stop de Masterplan): mientras haya una meta activa (en .git/masterplan-meta.json), la
// sesión no se detiene hasta que la ola esté terminada de verdad. A diferencia de /goal, este hook
// sí lee los archivos: comprueba tareas.json y la evidencia del gate en vez de interpretar la charla.
// La meta se guarda en .git/masterplan-meta.json para que un repo clonado no pueda activarla.
// Terminada = todas las tareas de la ola en "hecha" y masterplan/evidencia/ola-<n>.gate.txt con "exit 0".
// Se suelta sola si una tarea queda bloqueada, si algo espera a la persona o al llegar al tope de turnos.
// La activa y desactiva `masterplan.mjs goal <n> --activar | --desactivar`.

import fs from 'node:fs'
import path from 'node:path'

let ev = {}
try { ev = JSON.parse(fs.readFileSync(0, 'utf8') || '{}') } catch { process.exit(0) }
const raiz = ev.cwd || process.cwd()
const mp = path.join(raiz, 'masterplan')
const rutaMeta = rutaDeMeta(raiz)
if (!rutaMeta || !fs.existsSync(rutaMeta)) process.exit(0)

// La meta vive dentro de .git (no viaja con el repo): un proyecto clonado no puede traer una meta
// activa que tome el control de la sesión. Sin git no hay meta.
function rutaDeMeta(r) {
  const g = path.join(r, '.git')
  try {
    const st = fs.statSync(g)
    if (st.isDirectory()) return path.join(g, 'masterplan-meta.json')
    const m = fs.readFileSync(g, 'utf8').match(/^gitdir:\s*(.+)$/m)
    if (m) {
      // .git como archivo (worktree): el destino tiene que ser un gitdir real fuera del árbol del proyecto.
      const d = path.resolve(r, m[1].trim())
      const dentro = !path.relative(path.resolve(r), d).startsWith('..')
      if (!dentro && fs.existsSync(path.join(d, 'HEAD'))) return path.join(d, 'masterplan-meta.json')
    }
  } catch {}
  return null
}

const leerJSON = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch { return null } }
const meta = leerJSON(rutaMeta)
if (!meta || !meta.activa || !Number.isInteger(meta.ola) || meta.ola < 1) process.exit(0)
const TOPE = 50
meta.turnos_max = Math.min(Number.isInteger(meta.turnos_max) && meta.turnos_max > 0 ? meta.turnos_max : 30, TOPE)
if (!Number.isInteger(meta.turnos) || meta.turnos < 0) meta.turnos = 0
const ID = /^T\d{2,3}$/
const ESTADOS = new Set(['pendiente', 'en-curso', 'hecha', 'bloqueada'])
const seguro = t => ID.test(String(t.id)) && ESTADOS.has(t.estado)

const soltar = motivo => {
  meta.activa = false
  meta.cerrada = new Date().toISOString()
  meta.motivo = motivo
  fs.writeFileSync(rutaMeta, JSON.stringify(meta, null, 2) + '\n')
  process.stdout.write(JSON.stringify({ systemMessage: `Masterplan · meta de la ola ${meta.ola}: ${motivo}` }))
  process.exit(0)
}

const tareas = (leerJSON(path.join(mp, 'plan', 'tareas.json')) || []).filter(seguro)
const proyecto = leerJSON(path.join(mp, 'proyecto.json')) || {}
const deOla = tareas.filter(t => t.ola === meta.ola)
if (!deOla.length) soltar('no hay tareas en esa ola; meta cerrada.')

const bloqueadas = deOla.filter(t => t.estado === 'bloqueada')
if (bloqueadas.length) soltar(`${bloqueadas.map(t => t.id).join(', ')} quedó bloqueada; la persona decide cómo seguir.`)
if ((proyecto.pendientes_humanos || []).length) soltar('hay pendientes que solo la persona puede resolver (proyecto.json.pendientes_humanos).')

const faltan = deOla.filter(t => t.estado !== 'hecha')
const gate = path.join(mp, 'evidencia', `ola-${meta.ola}.gate.txt`)
const gateOk = fs.existsSync(gate) && /\bexit(?:\s*code)?\s*[:=]?\s*0\b/i.test(fs.readFileSync(gate, 'utf8'))
if (!faltan.length && gateOk) soltar('cumplida: todas las tareas en "hecha" y el gate en 0.')

meta.turnos += 1
if (meta.turnos > meta.turnos_max) soltar(`llegó al tope de ${meta.turnos_max} turnos sin cumplirse; revisa el estado con /masterplan:seguir estado.`)
fs.writeFileSync(rutaMeta, JSON.stringify(meta, null, 2) + '\n')

const pendiente = [
  faltan.length ? `tareas sin terminar: ${faltan.map(t => `${t.id} (${t.estado})`).join(', ')}` : '',
  gateOk ? '' : `falta la evidencia del gate rápido en masterplan/evidencia/ola-${meta.ola}.gate.txt con su "exit 0"`
].filter(Boolean).join('; ')
process.stdout.write(JSON.stringify({
  decision: 'block',
  reason: `Meta de Masterplan activa (ola ${meta.ola}, turno ${meta.turnos} de ${meta.turnos_max}): ${pendiente}. Sigue con fases/6-construir.md: integra, corre el gate rápido una vez y guarda su salida con la línea "exit <código>", pon los tags y marca las tareas. Si algo requiere a la persona, anótalo con masterplan.mjs auto pendiente "…" y la meta se suelta sola.`
}))
process.exit(0)
