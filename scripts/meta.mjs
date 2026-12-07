#!/usr/bin/env node
// Meta de ola (hook Stop de Masterplan): mientras haya una meta activa en masterplan/meta.json, la
// sesión no se detiene hasta que la ola esté terminada de verdad. A diferencia de /goal, este hook
// sí lee los archivos: comprueba tareas.json y la evidencia del gate en vez de interpretar la charla.
// Terminada = todas las tareas de la ola en "hecha" y masterplan/evidencia/ola-<n>.gate.txt con "exit 0".
// Se suelta sola si una tarea queda bloqueada, si algo espera a la persona o al llegar al tope de turnos.
// La activa y desactiva `masterplan.mjs goal <n> --activar | --desactivar`.

import fs from 'node:fs'
import path from 'node:path'

let ev = {}
try { ev = JSON.parse(fs.readFileSync(0, 'utf8') || '{}') } catch { process.exit(0) }
const raiz = ev.cwd || process.cwd()
const mp = path.join(raiz, 'masterplan')
const rutaMeta = path.join(mp, 'meta.json')
if (!fs.existsSync(rutaMeta)) process.exit(0)

const leerJSON = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch { return null } }
const meta = leerJSON(rutaMeta)
if (!meta || !meta.activa) process.exit(0)

const soltar = motivo => {
  meta.activa = false
  meta.cerrada = new Date().toISOString()
  meta.motivo = motivo
  fs.writeFileSync(rutaMeta, JSON.stringify(meta, null, 2) + '\n')
  process.stdout.write(JSON.stringify({ systemMessage: `Masterplan · meta de la ola ${meta.ola}: ${motivo}` }))
  process.exit(0)
}

const tareas = leerJSON(path.join(mp, 'plan', 'tareas.json')) || []
const proyecto = leerJSON(path.join(mp, 'proyecto.json')) || {}
const deOla = tareas.filter(t => t.ola === meta.ola)
if (!deOla.length) soltar('no hay tareas en esa ola; meta cerrada.')

const bloqueadas = deOla.filter(t => t.estado === 'bloqueada')
if (bloqueadas.length) soltar(`${bloqueadas.map(t => t.id).join(', ')} quedó bloqueada; la persona decide cómo seguir.`)
if ((proyecto.pendientes_humanos || []).length) soltar(`espera a la persona: ${proyecto.pendientes_humanos.join('; ')}.`)

const faltan = deOla.filter(t => t.estado !== 'hecha')
const gate = path.join(mp, 'evidencia', `ola-${meta.ola}.gate.txt`)
const gateOk = fs.existsSync(gate) && /\bexit(?:\s*code)?\s*[:=]?\s*0\b/i.test(fs.readFileSync(gate, 'utf8'))
if (!faltan.length && gateOk) soltar('cumplida: todas las tareas en "hecha" y el gate en 0.')

meta.turnos = (meta.turnos || 0) + 1
if (meta.turnos > (meta.turnos_max || 30)) soltar(`llegó al tope de ${meta.turnos_max || 30} turnos sin cumplirse; revisa el estado con /masterplan:seguir estado.`)
fs.writeFileSync(rutaMeta, JSON.stringify(meta, null, 2) + '\n')

const pendiente = [
  faltan.length ? `tareas sin terminar: ${faltan.map(t => `${t.id} (${t.estado})`).join(', ')}` : '',
  gateOk ? '' : `falta la evidencia del gate rápido en masterplan/evidencia/ola-${meta.ola}.gate.txt con su "exit 0"`
].filter(Boolean).join('; ')
process.stdout.write(JSON.stringify({
  decision: 'block',
  reason: `Meta de Masterplan activa (ola ${meta.ola}, turno ${meta.turnos} de ${meta.turnos_max || 30}): ${pendiente}. Sigue con fases/6-construir.md: integra, corre el gate rápido una vez y guarda su salida con la línea "exit <código>", pon los tags y marca las tareas. Si algo requiere a la persona, anótalo con masterplan.mjs auto pendiente "…" y la meta se suelta sola.`
}))
process.exit(0)
