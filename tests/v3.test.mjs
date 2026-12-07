// Pruebas de Masterplan 3.0: plan de trabajo, módulos, meta de ola (hook Stop) y exportación portable.
// Correr: npm test

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(RAIZ, 'scripts', 'masterplan.mjs')
const META = path.join(RAIZ, 'scripts', 'meta.mjs')

const escribir = (dir, rel, texto) => { const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, texto) }
const leer = (dir, rel) => fs.readFileSync(path.join(dir, rel), 'utf8')
const mp = (dir, ...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: 'utf8' })
const meta = dir => { const r = spawnSync(process.execPath, [META], { input: JSON.stringify({ cwd: dir }), encoding: 'utf8' }); return r.stdout ? JSON.parse(r.stdout) : null }

const tarea = (id, ola, estado, modulo) => ({
  id, titulo: `Tarea ${id}`, ola, depende: [], agente: 'masterplan:constructor', archivos: [`src/${id}.ts`], hacer: `Hacer ${id}`,
  criterios: ['CUANDO a EL SISTEMA DEBE b', 'CUANDO c EL SISTEMA DEBE d'], verificar: ['npm test'],
  checkpoint: `git commit -m ${id} && git tag mp-${id}`, estado, ...(modulo ? { modulo } : {})
})

function proyecto(pr = {}, tareas) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mpv3-'))
  fs.mkdirSync(path.join(dir, '.git'))
  escribir(dir, 'masterplan/proyecto.json', JSON.stringify({
    nombre: 'citas', modo: 'greenfield', fase: 3, creado: '2026-12-07', objetivo: 'Reservar turnos sin WhatsApp.',
    alcance: { version: 'recomendada', flujoPrincipal: ['entra', 'reserva'], noGoals: ['a', 'b', 'c', 'd', 'e'] },
    modulos: [{ nombre: 'cuentas', objetivo: 'login' }, { nombre: 'citas', objetivo: 'reservar' }], ...pr
  }))
  if (tareas) escribir(dir, 'masterplan/plan/tareas.json', JSON.stringify(tareas))
  return dir
}

test('plan: PLAN.md trae objetivo, módulos con avance, hoja de ruta, olas y siguiente paso', () => {
  const dir = proyecto({ fase: 6 }, [tarea('T01', 1, 'hecha', 'cuentas'), tarea('T02', 1, 'pendiente', 'citas'), tarea('T03', 2, 'pendiente', 'citas')])
  assert.equal(mp(dir, 'plan', '--escribir').status, 0)
  const md = leer(dir, 'masterplan/PLAN.md')
  for (const s of ['## Objetivo', '## Módulos', '## Hoja de ruta', '## Olas', '## Siguiente paso', 'Reservar turnos sin WhatsApp.'])
    assert.ok(md.includes(s), `falta ${s}`)
  assert.match(md, /\| cuentas \| login \| 1\/1 \| 1 \|/)
  assert.match(md, /\| citas \| reservar \| 0\/2 \| 1, 2 \|/)
  assert.match(md, /- \[x\] T01/)
  assert.match(md, /Tiempo restante estimado/)
  assert.match(mp(dir, 'estado').stdout, /Módulos: citas 0\/2 · cuentas 1\/1/)
})

test('validar: desde la fase 3 exige PLAN.md y que las tareas usen módulos declarados', () => {
  const dir = proyecto({}, [tarea('T01', 1, 'pendiente', 'pagos')])
  const sin = JSON.parse(mp(dir, 'validar', '--json').stdout)
  assert.ok(sin.some(h => h.donde === 'masterplan/PLAN.md' && h.sev === 'MAJOR'), JSON.stringify(sin))
  assert.ok(sin.some(h => /pagos/.test(h.texto)))
  mp(dir, 'plan', '--escribir')
  const con = JSON.parse(mp(dir, 'validar', '--json').stdout)
  assert.ok(!con.some(h => h.donde === 'masterplan/PLAN.md'))
})

test('modulo: nuevo crea el contrato y su prueba; revisar detecta imports a la parte interna de otro módulo', () => {
  const dir = proyecto()
  escribir(dir, 'package.json', JSON.stringify({ devDependencies: { vitest: '1' } }))
  escribir(dir, 'tsconfig.json', '{}')
  assert.equal(mp(dir, 'modulo', 'nuevo', 'citas').status, 0)
  assert.equal(mp(dir, 'modulo', 'nuevo', 'cuentas').status, 0)
  assert.equal(mp(dir, 'modulo', 'nuevo', 'Mal_Nombre').status, 1)
  assert.match(leer(dir, 'src/modules/citas/index.ts'), /única puerta pública/)
  assert.match(leer(dir, 'src/modules/citas/citas.test.ts'), /from 'vitest'/)
  assert.equal(mp(dir, 'modulo', 'revisar').status, 0)
  escribir(dir, 'src/modules/cuentas/datos/repo.ts', 'export const x = 1\n')
  escribir(dir, 'src/modules/citas/logica/ok.ts', "import { cuentas } from '@/modules/cuentas'\nimport s from '@/modules/cuentas/index.server'\n")
  assert.equal(mp(dir, 'modulo', 'revisar').status, 0)
  escribir(dir, 'src/modules/citas/logica/mal.ts', "import { x } from '@/modules/cuentas/datos/repo'\nimport y from '../../cuentas/datos/repo'\n")
  const r = mp(dir, 'modulo', 'revisar', '--json')
  assert.equal(r.status, 1)
  assert.equal(JSON.parse(r.stdout).violaciones.length, 2)
})

test('meta: el hook Stop bloquea hasta que la ola cumple y se suelta ante una tarea bloqueada', () => {
  const dir = proyecto({ fase: 6 }, [tarea('T01', 1, 'hecha'), tarea('T02', 1, 'pendiente')])
  assert.equal(meta(dir), null) // sin meta activa no hace nada
  assert.equal(mp(dir, 'goal', '1', '--activar').status, 0)
  const b = meta(dir)
  assert.equal(b.decision, 'block')
  assert.match(b.reason, /T02 \(pendiente\)/)
  assert.match(b.reason, /ola-1\.gate\.txt/)
  const ts = JSON.parse(leer(dir, 'masterplan/plan/tareas.json')); ts[1].estado = 'hecha'
  escribir(dir, 'masterplan/plan/tareas.json', JSON.stringify(ts))
  assert.equal(meta(dir).decision, 'block') // falta la evidencia del gate
  escribir(dir, 'masterplan/evidencia/ola-1.gate.txt', 'tests ok\nexit 0\n')
  assert.match(meta(dir).systemMessage, /cumplida/)
  assert.equal(meta(dir), null)

  const otro = proyecto({ fase: 6 }, [tarea('T01', 1, 'bloqueada')])
  mp(otro, 'goal', '1', '--activar')
  assert.match(meta(otro).systemMessage, /bloqueada/)
  // Una meta que viene dentro del repo (masterplan/meta.json) no se obedece.
  const clonado = proyecto({ fase: 6 }, [tarea('T01', 1, 'pendiente')])
  escribir(clonado, 'masterplan/meta.json', JSON.stringify({ activa: true, ola: 1, turnos_max: 999 }))
  assert.equal(meta(clonado), null)
  const tope = proyecto({ fase: 6 }, [tarea('T01', 1, 'pendiente')])
  mp(tope, 'goal', '1', '--activar', '--turnos=1')
  assert.equal(meta(tope).decision, 'block')
  assert.match(meta(tope).systemMessage, /tope/)
})

test('exportar: AGENTS.md, GEMINI.md, skills estándar y CLI portable sin rutas del plugin', () => {
  const dir = proyecto({ fase: 6 }, [tarea('T01', 1, 'pendiente', 'citas')])
  escribir(dir, 'AGENTS.md', '# Mi proyecto\nReglas propias.\n')
  assert.equal(mp(dir, 'exportar').status, 0)
  assert.equal(mp(dir, 'exportar').status, 0) // idempotente
  const agents = leer(dir, 'AGENTS.md')
  assert.match(agents, /^# Mi proyecto/)
  assert.equal(agents.match(/masterplan:inicio/g).length, 1)
  assert.ok(Buffer.byteLength(agents) < 32 * 1024)
  assert.equal(leer(dir, 'GEMINI.md').trim(), '@AGENTS.md')
  for (const s of ['masterplan', 'arquitecto-prompts', 'kit-modulos', 'agente-constructor', 'mp-seguir']) {
    const sk = leer(dir, `.agents/skills/${s}/SKILL.md`)
    assert.match(sk, new RegExp(`^---\\nname: ${s}\\ndescription: "`))
    assert.doesNotMatch(sk, /CLAUDE_PLUGIN_ROOT|user_config/)
  }
  assert.doesNotMatch(agents, /CLAUDE_PLUGIN_ROOT/)
  const cli = spawnSync(process.execPath, [path.join(dir, 'masterplan', 'bin', 'masterplan.mjs'), 'brief', 'T01', '--json'], { cwd: dir, encoding: 'utf8' })
  assert.equal(cli.status, 0, cli.stderr)
  assert.equal(JSON.parse(cli.stdout).revision.ok, true)
})
