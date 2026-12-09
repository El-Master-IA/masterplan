// Pruebas del contrato de instrucciones: brief, goal, instruccion revisar y revisión en el hook.
// Correr: npm test

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { revisar, componer, SECCIONES } from '../scripts/contrato.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(RAIZ, 'scripts', 'masterplan.mjs')
const POLITICAS = path.join(RAIZ, 'scripts', 'politicas.mjs')

const escribir = (dir, rel, texto) => { const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, texto) }
const mp = (dir, ...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: 'utf8' })

const tarea = (id, ola = 1, extra = {}) => ({
  id, titulo: `Tarea ${id}`, ola, depende: [], agente: 'masterplan:constructor', specs: ['AUTH-001'],
  archivos: [`src/${id}.ts`], hacer: `Hacer ${id} concreto`,
  criterios: ['CUANDO un anónimo pide /app EL SISTEMA DEBE redirigir a /login'],
  verificar: ['npm test'], checkpoint: `git commit -m "${id}"`, estado: 'pendiente', ...extra
})

function proyecto(pr = {}, tareas = [tarea('T01'), tarea('T02'), tarea('T03', 2)]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mpcontrato-'))
  escribir(dir, 'masterplan/proyecto.json', JSON.stringify({ nombre: 'demo', modo: 'greenfield', fase: 6, rigor: 'medio', creado: '2026-12-07', ...pr }))
  escribir(dir, 'masterplan/specs/auth.md', '# Auth\n### AUTH-001\nCUANDO el anónimo entra EL SISTEMA DEBE pedir login.\n')
  escribir(dir, 'masterplan/plan/tareas.json', JSON.stringify(tareas))
  escribir(dir, 'masterplan/plan/gate.md', '# Gate\n\n## Gate rápido\n- `npm run lint`\n- `npm run typecheck`\n- `npm test`\n\n## Completo\n- `npm run build`\n')
  return dir
}

function hook(dir, evento) {
  const r = spawnSync(process.execPath, [POLITICAS, 'pre'], { input: JSON.stringify({ cwd: dir, ...evento }), encoding: 'utf8' })
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null
}

const buena = componer('Revisión de prueba', {
  objetivo: 'Encontrar defectos del diff de la ola 1. Termina cuando cada hallazgo tiene archivo:línea.',
  contexto: ['Proyecto: /tmp/demo', 'Diff: `git diff main..mp-T01`'],
  entregable: 'Tabla con severidad, archivo:línea y arreglo.',
  limites: 'Solo lees; no editas archivos.',
  verificacion: 'Cada BLOCKER trae el comando que lo demuestra, por ejemplo `npm test`.',
  sinSaber: 'Anota la duda como pregunta abierta al final.'
})

test('contrato: una instrucción con las seis secciones pasa y una incompleta no', () => {
  const ok = revisar(buena)
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.avisos, [])
  const mala = revisar('# Hazlo\n\nRevisa el código y dime si funciona.')
  assert.equal(mala.ok, false)
  assert.equal(mala.faltan.length, SECCIONES.length)
})

test('contrato: avisa de palabras vagas, mayúsculas enfáticas y verificación sin comando', () => {
  const t = buena.replace('Tabla con severidad', 'Que funciona. Tabla con severidad').replace('Solo lees', 'NUNCA edites. Solo lees')
    .replace(/## Verificación\n.*\n/, '## Verificación\nRevisar a ojo.\n')
  const r = revisar(t)
  assert.equal(r.ok, true)
  assert.ok(r.avisos.some(a => /funciona/.test(a)))
  assert.ok(r.avisos.some(a => /NUNCA/.test(a)))
  assert.ok(r.avisos.some(a => /comando/.test(a)))
})

test('contrato: un ## dentro de un bloque de código no abre sección', () => {
  const r = revisar(buena.replace('## Si no sabes\n', '```md\n## Si no sabes\n```\n'))
  assert.deepEqual(r.faltan, ['Si no sabes'])
})

test('brief: la instrucción de una tarea cumple el contrato y conserva worktree, rama y spec', () => {
  const dir = proyecto()
  const r = mp(dir, 'brief', 'T01', '--json')
  assert.equal(r.status, 0, r.stderr)
  const b = JSON.parse(r.stdout)
  assert.equal(b.revision.ok, true, JSON.stringify(b.revision))
  assert.deepEqual(b.revision.avisos, [])
  assert.match(b.md, /git worktree add/)
  assert.match(b.md, /rama mp-T01/)
  assert.match(b.md, /CUANDO el anónimo entra EL SISTEMA DEBE pedir login/)
  assert.match(b.md, /## Verificación\nCorre en orden[\s\S]*`npm test`/)
  assert.equal(mp(dir, 'brief', 'T99').status, 1)
})

test('ola --escribir: los briefs que deja en disco pasan instruccion revisar', () => {
  const dir = proyecto()
  assert.equal(mp(dir, 'ola', '1', '--escribir').status, 0)
  const archivo = path.join(dir, 'masterplan', 'olas', 'ola-1', 'T02.brief.md')
  const r = mp(dir, 'instruccion', 'revisar', archivo)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  escribir(dir, 'mala.md', '# Algo\nHaz lo que puedas.')
  assert.equal(mp(dir, 'instruccion', 'revisar', path.join(dir, 'mala.md')).status, 1)
})

test('goal: la meta de la ola lista sus tareas, el gate rápido y un límite de turnos', () => {
  const dir = proyecto()
  const r = mp(dir, 'goal', '--json')
  assert.equal(r.status, 0, r.stderr)
  const g = JSON.parse(r.stdout)
  assert.equal(g.ola, 1)
  assert.deepEqual(g.tareas, ['T01', 'T02'])
  assert.deepEqual(g.gate, ['npm run lint', 'npm run typecheck', 'npm test'])
  assert.match(g.goal, /^\/goal Ola 1 /)
  assert.match(g.goal, /detente después de \d+ turnos/)
  assert.ok(g.goal.length <= 4006)
  const dos = JSON.parse(mp(dir, 'goal', '2', '--turnos=12', '--json').stdout)
  assert.deepEqual(dos.tareas, ['T03'])
  assert.match(dos.goal, /12 turnos/)
})

test('hook: avisa por defecto, bloquea en modo estricto y no toca agentes ajenos', () => {
  const dir = proyecto()
  const malo = { tool_name: 'Agent', tool_input: { subagent_type: 'masterplan:revisor-codigo', description: 'x', prompt: 'Revisa el diff.' } }
  const aviso = hook(dir, malo)
  assert.equal(aviso.permissionDecision, undefined)
  assert.match(aviso.additionalContext, /MP-INS-01/)
  assert.equal(hook(dir, { ...malo, tool_input: { ...malo.tool_input, prompt: buena } }), null)
  assert.equal(hook(dir, { ...malo, tool_input: { ...malo.tool_input, subagent_type: 'Explore' } }), null)

  const estricto = proyecto({ contrato: 'estricto' })
  const bloqueo = hook(estricto, malo)
  assert.equal(bloqueo.permissionDecision, 'deny')
  assert.match(bloqueo.permissionDecisionReason, /## Objetivo/)

  const sesion = hook(estricto, { tool_name: 'mcp__ccd_session__start_session', tool_input: { prompt: 'Construye la tarea T01 de Masterplan.' } })
  assert.equal(sesion.permissionDecision, 'deny')

  const fuera = fs.mkdtempSync(path.join(os.tmpdir(), 'mpfuera-'))
  assert.equal(hook(fuera, malo), null)
})
