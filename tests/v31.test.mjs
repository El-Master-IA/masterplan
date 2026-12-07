// Pruebas de Masterplan 3.1: errores conocidos del plano, registro del constructor literal,
// plano autosuficiente y puesta al día de versiones. Correr: npm test

import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { revisarErrores } from '../scripts/errores.mjs'
import { salto, registroDe } from '../scripts/versiones.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(RAIZ, 'scripts', 'masterplan.mjs')
const EJEMPLO = path.join(RAIZ, 'examples', 'contador')
const mp = (dir, ...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: dir, encoding: 'utf8' })
const escribir = (dir, rel, texto) => { const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, texto) }
const copiaEjemplo = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  fs.cpSync(path.join(EJEMPLO, 'masterplan'), path.join(dir, 'masterplan'), { recursive: true, filter: s => !s.includes(`${path.sep}plano`) })
  return dir
}
const tarea = (id, ola, extra = {}) => ({ id, titulo: id, ola, archivos: [`src/${id}.mjs`], verificar: ['node --test'], checkpoint: `git add -A && git commit -m ${id} && git tag mp-${id}`, ...extra })
// PL-10 (.gitattributes) se prueba aparte; aquí estorba en cada carpeta temporal.
const codigos = h => h.map(x => x.texto.slice(0, 5)).filter(c => c !== 'PL-10')

test('el proyecto de ejemplo pasa validar sin hallazgos', () => {
  const r = mp(copiaEjemplo(), 'validar')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /sin hallazgos/)
})

test('PL-01: un conteo escrito que no cuadra con las tareas', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  escribir(dir, 'masterplan/arquitectura.md', 'El plan tiene 4 tareas.\nCada ola tiene al menos 2 tareas.\n')
  const h = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [tarea('T01', 1, { archivos: ['.gitignore'] }), tarea('T02', 2), tarea('T03', 3)] })
  assert.deepEqual(codigos(h), ['PL-01'])
  assert.match(h[0].texto, /hay 3/)
})

test('PL-02: dos puertos locales distintos', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  escribir(dir, 'masterplan/arquitectura.md', 'Corre en http://localhost:3000\n')
  const h = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [tarea('T01', 1, { archivos: ['.gitignore'], verificar: ['curl -sf http://localhost:5173/salud'] })] })
  assert.deepEqual(codigos(h), ['PL-02'])
})

test('PL-03, PL-06 y PL-07: comandos de verificación frágiles; la forma segura pasa', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n')
  const h = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [
    tarea('T01', 1, { verificar: ['! node cli.mjs', 'node cli.mjs x; test $? -eq 3', 'node cli.mjs || true'] }),
    tarea('T02', 1, { verificar: ['git status --porcelain | wc -l', 'test -f src/a.mjs'] }),
    tarea('T03', 1, { verificar: ['rc=0; node cli.mjs x || rc=$?; test "$rc" -eq 3'] })
  ] })
  assert.deepEqual(codigos(h).sort(), ['PL-03', 'PL-03', 'PL-03', 'PL-06', 'PL-07'])
  assert.ok(!h.some(x => x.donde.endsWith('T03')))
})

test('PL-04: .gitignore después del primer commit, y sin .gitignore', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  const tarde = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [tarea('T01', 1), tarea('T02', 2, { archivos: ['.gitignore'] })] })
  assert.deepEqual(codigos(tarde), ['PL-04'])
  assert.match(tarde[0].texto, /ola 2/)
  const nunca = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [tarea('T01', 1)] })
  assert.deepEqual(codigos(nunca), ['PL-04'])
})

test('PL-05 y PL-08: depende de un documento NO APLICA; crea un archivo ignorado', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  fs.writeFileSync(path.join(dir, '.gitignore'), 'dist/\n*.log\n')
  escribir(dir, 'masterplan/api.md', '# API\n\nNO APLICA: sin servidor.\n')
  const h = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [
    tarea('T01', 1, { hacer: 'Implementa los endpoints de api.md' }),
    tarea('T02', 1, { archivos: ['dist/app.js', 'logs/error.log'] })
  ] })
  assert.deepEqual(codigos(h).sort(), ['PL-05', 'PL-08', 'PL-08'])
})

test('PL-03 con status y PL-09: variable de solo lectura en zsh y archivos que nadie crea', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n')
  fs.writeFileSync(path.join(dir, 'datos.md'), 'x\n')
  const h = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5, metricaExito: 'node bin/c.mjs README.md sale 0' }, tareas: [
    tarea('T01', 1, { archivos: ['bin/c.mjs', 'notas.md'], verificar: ['status=0; node bin/c.mjs x.txt || status=$?; test "$status" -eq 3', 'node bin/c.mjs datos.md', 'node bin/c.mjs notas.md', 'node bin/c.mjs falta.json'] })
  ] })
  assert.deepEqual(codigos(h).sort(), ['PL-03', 'PL-09', 'PL-09'])
  assert.ok(h.some(x => /README\.md/.test(x.texto)) && h.some(x => /falta\.json/.test(x.texto)))
})

test('salida: verifica un código de salida exacto sin shell', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  assert.equal(mp(dir, 'salida', '3', '--', 'node', '-e', 'process.exit(3)').status, 0)
  const mal = mp(dir, 'salida', '3', '--', 'node', '-e', 'process.exit(1)')
  assert.notEqual(mal.status, 0)
  assert.match(mal.stderr, /salió 1; se esperaba 3/)
  assert.notEqual(mp(dir, 'salida', '3', 'node').status, 0)
  const h = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [tarea('T01', 1, { archivos: ['.gitignore'], verificar: ['node masterplan/bin/masterplan.mjs salida 3 -- node bin/c.mjs no-existe.txt'] })] })
  assert.deepEqual(codigos(h), [])
})

test('PL-10: sin .gitattributes avisa; con la tarea que lo crea, no', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp31-'))
  const sin = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [tarea('T01', 1, { archivos: ['.gitignore'] })] })
  assert.ok(sin.some(x => x.texto.startsWith('PL-10') && x.sev === 'MINOR'))
  const con = revisarErrores({ raiz: dir, mp: path.join(dir, 'masterplan'), pr: { fase: 5 }, tareas: [tarea('T01', 1, { archivos: ['.gitignore', '.gitattributes'] })] })
  assert.ok(!con.some(x => x.texto.startsWith('PL-10')))
})

test('cierre: corre el gate en una copia limpia y detecta lo que no está en git', () => {
  const dir = copiaEjemplo()
  const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' })
  git('init', '-q'); git('config', 'user.email', 't@example.com'); git('config', 'user.name', 't')
  escribir(dir, 'masterplan/plan/gate.md', '# Gate\n\n## Gate rápido\n- `node revisa.mjs`\n')
  escribir(dir, 'revisa.mjs', "import fs from 'node:fs'; process.exit(fs.existsSync('dato.txt') ? 0 : 1)\n")
  fs.writeFileSync(path.join(dir, 'dato.txt'), 'x')
  git('add', 'masterplan', 'revisa.mjs'); git('commit', '-qm', 'base')
  const falla = mp(dir, 'cierre')
  assert.equal(falla.status, 1, 'dato.txt no está en git: en la copia limpia falla')
  git('add', 'dato.txt'); git('commit', '-qm', 'dato')
  const pasa = mp(dir, 'cierre')
  assert.equal(pasa.status, 0, pasa.stdout + pasa.stderr)
  assert.match(pasa.stdout, /el gate pasa en una copia limpia/)
})

test('registro: desviaciones y adivinanzas se cuentan, se resuelven y validar avisa las abiertas', () => {
  const dir = copiaEjemplo()
  assert.equal(mp(dir, 'registro', 'T02', 'adivinanza', 'el plano no decía si los tabs cuentan como espacio').status, 0)
  assert.equal(mp(dir, 'registro', 'T03', 'desviacion', 'el comando de verificación usaba otra ruta').status, 0)
  assert.notEqual(mp(dir, 'registro', 'T02', 'otra', 'x').status, 0)
  const j = JSON.parse(mp(dir, 'registro', '--json').stdout)
  assert.equal(j.desviaciones, 1); assert.equal(j.adivinanzas, 1); assert.equal(j.abiertas, 2)
  assert.match(mp(dir, 'validar').stdout, /adivinanza de T02 sin llevar al plano/)
  assert.equal(mp(dir, 'registro', 'resolver', '1', 'spec CON-001 aclara los tabs').status, 0)
  assert.doesNotMatch(mp(dir, 'validar').stdout, /adivinanza de T02/)
  assert.match(mp(dir, 'estado').stdout, /Construcción literal: 1 desviaciones · 1 adivinanzas · 1 sin llevar al plano/)
})

test('plano: paquete completo, NO APLICA explícito, prompts para cualquier IA y copia que no pisa', () => {
  const dir = copiaEjemplo()
  const r = mp(dir, 'plano', '--escribir')
  assert.equal(r.status, 0, r.stderr)
  const P = path.join(dir, 'masterplan', 'plano')
  const plano = fs.readFileSync(path.join(P, 'PLANO.md'), 'utf8')
  for (const s of ['Cómo construir con este plano', 'Qué se construye y qué no', 'Arquitectura', 'Datos', 'Seguridad', 'Requisitos', 'Preparar todo', 'Orden de construcción', 'Cierre'])
    assert.match(plano, new RegExp(`## \\d+\\. ${s}`), s)
  assert.match(plano, /### T03 · Programa de terminal/)
  assert.match(plano, /Punto de retorno si la siguiente tarea sale mal: `mp-T02`/)
  assert.match(plano, /NO APLICA/)
  assert.match(plano, /No supongas nada que el plano no diga/)
  const prompts = fs.readFileSync(path.join(P, 'PROMPTS.md'), 'utf8')
  for (const ia of ['Claude Code', 'Codex', 'Antigravity', 'Gemini CLI', 'Grok', 'Hermes']) assert.match(prompts, new RegExp(ia))
  assert.match(prompts, /deben ser 3/)
  assert.equal(JSON.parse(fs.readFileSync(path.join(P, 'tareas.json'), 'utf8')).length, 3)
  for (const f of ['masterplan.mjs', 'contrato.mjs', 'errores.mjs', 'versiones.mjs', 'plano.mjs']) assert.ok(fs.existsSync(path.join(P, 'proyecto', 'masterplan', 'bin', f)), f)
  // copiar.mjs: no pisa un AGENTS.md existente y se puede correr dos veces
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), 'mío\n')
  const c1 = spawnSync(process.execPath, [path.join(P, 'copiar.mjs')], { cwd: dir, encoding: 'utf8' })
  assert.equal(c1.status, 0, c1.stderr)
  assert.equal(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), 'mío\n')
  assert.ok(fs.existsSync(path.join(dir, 'GEMINI.md')))
  const c2 = spawnSync(process.execPath, [path.join(P, 'copiar.mjs')], { cwd: dir, encoding: 'utf8' })
  assert.match(c2.stdout, /✓ 0 copiados/)
  // El CLI copiado funciona sin el plugin
  const est = spawnSync(process.execPath, [path.join(dir, 'masterplan', 'bin', 'masterplan.mjs'), 'tarea'], { cwd: dir, encoding: 'utf8' })
  assert.match(est.stdout, /T01/)
})

test('plano: no se entrega con huecos', () => {
  const dir = copiaEjemplo()
  fs.rmSync(path.join(dir, 'masterplan', 'seguridad.md'))
  const r = mp(dir, 'plano', '--escribir')
  assert.notEqual(r.status, 0)
  assert.match(r.stderr, /seguridad\.md/)
})

test('versiones: salto semver y registro por fuente', () => {
  assert.equal(salto('1.2.3', '1.2.4'), 'parche')
  assert.equal(salto('^1.2.3', '1.3.0'), 'menor')
  assert.equal(salto('1.9.0', '2.0.0'), 'mayor')
  assert.equal(salto('0.4.1', '0.5.0'), 'mayor')
  assert.equal(salto('2.0.0', '2.0.0'), 'igual')
  assert.equal(registroDe('zod', 'https://www.npmjs.com/package/zod'), 'npm')
  assert.equal(registroDe('fastapi', 'https://pypi.org/project/fastapi/'), 'pypi')
  assert.equal(registroDe('algo', 'https://example.com'), null)
})

test('versiones revisar --aplicar: escribe solo las que no rompen, en proyecto.json y en el plano', async () => {
  const datos = { zod: { latest: '3.25.1' }, react: { latest: '20.0.0' }, viejo: { latest: '1.0.1', deprecated: 'usa nuevo' } }
  const srv = http.createServer((req, res) => {
    const n = decodeURIComponent(req.url.slice(1))
    const d = datos[n]
    if (!d) { res.writeHead(404); return res.end() }
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ 'dist-tags': { latest: d.latest }, versions: { [d.latest]: d.deprecated ? { deprecated: d.deprecated } : {} }, time: { [d.latest]: '2026-12-01T00:00:00Z' } }))
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${srv.address().port}`
  try {
    const dir = copiaEjemplo()
    const pj = path.join(dir, 'masterplan', 'proyecto.json')
    const pr = JSON.parse(fs.readFileSync(pj, 'utf8'))
    pr.versiones = { zod: { version: '3.24.0', fuente: 'https://www.npmjs.com/package/zod', verificado: '2026-06-01' }, react: { version: '19.1.0', fuente: 'https://www.npmjs.com/package/react', verificado: '2026-06-01' }, viejo: { version: '1.0.0', fuente: 'https://www.npmjs.com/package/viejo', verificado: '2026-06-01' } }
    fs.writeFileSync(pj, JSON.stringify(pr))
    escribir(dir, 'masterplan/arquitectura.md', '# Arquitectura\n\nValidación con zod@3.24.0 y UI con react@19.1.0.\n')
    const salida = await new Promise((ok) => {
      const p = spawn(process.execPath, [CLI, 'versiones', 'revisar', '--aplicar', '--json'], { cwd: dir, env: { ...process.env, MP_REGISTRO_NPM: base } })
      let out = ''; p.stdout.on('data', d => { out += d }); p.on('close', code => ok({ code, out }))
    })
    const j = JSON.parse(salida.out)
    assert.equal(salida.code, 1, 'un paquete deprecado deja salida 1')
    assert.deepEqual(j.aplicadas.sort(), ['viejo', 'zod'])
    assert.equal(j.filas.find(f => f.nombre === 'react').salto, 'mayor')
    const nuevo = JSON.parse(fs.readFileSync(pj, 'utf8')).versiones
    assert.equal(nuevo.zod.version, '3.25.1'); assert.equal(nuevo.react.version, '19.1.0')
    const arq = fs.readFileSync(path.join(dir, 'masterplan', 'arquitectura.md'), 'utf8')
    assert.match(arq, /zod@3\.25\.1/); assert.match(arq, /react@19\.1\.0/)
  } finally { srv.close() }
})
