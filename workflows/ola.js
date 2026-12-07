export const meta = {
  name: 'ola-workflow',
  description: 'Construye una ola de Masterplan: un constructor por tarea en paralelo, luego revisión de código y auditoría de seguridad sobre el diff de la ola',
  whenToUse: 'Fase 6 de Masterplan, con tareas libres en plan/tareas.json. La integración (merge, gate, tags) la hace el conductor después.',
  phases: [
    { title: 'Preparar', detail: 'masterplan.mjs ola --escribir --json (agente barato)' },
    { title: 'Construir', detail: 'un masterplan:constructor por tarea, en su worktree y rama mp-<id>' },
    { title: 'Revisar', detail: 'masterplan:revisor-codigo y masterplan:auditor-seguridad en paralelo' },
  ],
}

// args (todo opcional): número de ola, o { ola, max, plugin_root, autorizado, base }
//   ola          número de ola; sin él, la primera con tareas libres
//   max          tope de agentes en paralelo (nunca más de 6 ni más que paralelo_max)
//   plugin_root  ruta absoluta del plugin masterplan (donde está scripts/masterplan.mjs)
//   autorizado   true si la persona ya autorizó lanzar varias sesiones a la vez
//   base         rama contra la que se mide el diff (por defecto la rama actual del proyecto)
const A = typeof args === 'number' ? { ola: args } : (args && typeof args === 'object' ? args : {})
const TOPE = 6

const SECCIONES = ['## Objetivo', '## Contexto', '## Entregable', '## Límites', '## Verificación', '## Si no sabes']
const tieneContrato = texto => typeof texto === 'string' && SECCIONES.every(s => texto.includes(s))

// ---------- schemas ----------
const PREPARAR = {
  type: 'object',
  properties: {
    sin_tareas: { type: 'boolean' },
    mensaje: { type: 'string' },
    error: { type: 'string' },
    ola: { type: 'number' },
    paralelo_max: { type: 'number' },
    rigor: { type: 'string' },
    confirmar: { type: 'boolean' },
    revision: { type: 'string' },
    esperan: { type: 'array', items: { type: 'string' } },
    conflictos: { type: 'array', items: { type: 'string' } },
    lanzar: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          titulo: { type: 'string' },
          rama: { type: 'string' },
          worktree: { type: 'string' },
          brief: { type: 'string' },
          kit: { type: 'string' },
        },
        required: ['id', 'rama'],
      },
    },
    briefs: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, brief: { type: 'string' } },
        required: ['id', 'brief'],
      },
    },
  },
  required: ['lanzar', 'briefs'],
}

const CONSTRUCTOR = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    estado: { type: 'string', enum: ['lista', 'bloqueada', 'con-dudas'] },
    rama: { type: 'string' },
    commit: { type: 'string' },
    evidencia: { type: 'string' },
    criterios: {
      type: 'array',
      items: {
        type: 'object',
        properties: { criterio: { type: 'string' }, cumplido: { type: 'boolean' } },
        required: ['criterio', 'cumplido'],
      },
    },
    verificacion: {
      type: 'array',
      items: {
        type: 'object',
        properties: { comando: { type: 'string' }, codigo_salida: { type: 'number' } },
        required: ['comando', 'codigo_salida'],
      },
    },
    dudas: { type: 'array', items: { type: 'string' } },
  },
  required: ['id', 'estado', 'rama'],
}

const REVISION = {
  type: 'object',
  properties: {
    veredicto: { type: 'string', enum: ['PASS', 'FAIL'] },
    resumen: { type: 'string' },
    hallazgos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severidad: { type: 'string', enum: ['BLOCKER', 'MAJOR', 'MINOR'] },
          tarea: { type: 'string' },
          archivo: { type: 'string' },
          linea: { type: 'number' },
          descripcion: { type: 'string' },
        },
        required: ['severidad', 'descripcion'],
      },
    },
  },
  required: ['veredicto', 'hallazgos'],
}

// ---------- prompts (contrato de seis secciones: skills/arquitecto-prompts) ----------
function promptPreparar() {
  const olaArg = A.ola ? ` ${A.ola}` : ''
  const cli = A.plugin_root
    ? `node "${A.plugin_root}/scripts/masterplan.mjs"`
    : 'node <ruta a masterplan.mjs>'
  return `# Preparar la ola de Masterplan

## Objetivo
Correr el comando que calcula la ola y devolver su salida JSON sin cambiarla. Queda terminado cuando devuelves el objeto con \`lanzar\` (tareas libres) y \`briefs\` (un brief completo por tarea).

## Contexto
- Directorio de trabajo: la raíz del proyecto que usa Masterplan (la que contiene \`masterplan/\`).
- Comando: \`${cli} ola${olaArg} --escribir --json\`
- Ubicación del CLI: ${A.plugin_root ? `\`${A.plugin_root}/scripts/masterplan.mjs\` (dada por el conductor).` : 'no te la dieron. Prueba en este orden: `masterplan/bin/masterplan.mjs` del proyecto, y si no existe, busca `scripts/masterplan.mjs` bajo `~/.claude/plugins` (en Windows, `%USERPROFILE%\\.claude\\plugins`).'}
- La salida trae \`ola\`, \`paralelo_max\`, \`rigor\`, \`lanzar[]\`, \`esperan\`, \`conflictos\`, \`confirmar\`, \`revision\` y \`briefs[]\` ({id, brief}). Los briefs ya cumplen el contrato de seis secciones.
- Si el comando imprime "No hay tareas libres", no hay nada que construir.

## Entregable
Un objeto con el schema pedido, copiando los valores tal como los imprimió el comando:
- \`lanzar\`, \`briefs\`, \`esperan\`, \`conflictos\`, \`confirmar\`, \`revision\`, \`ola\`, \`paralelo_max\`, \`rigor\`.
- En cada elemento de \`briefs\`, el texto completo del brief, sin resumir, sin recortar y sin reescribir.
- En cada elemento de \`lanzar\`, añade \`kit\`: el valor de la línea "Kit:" de su brief (por ejemplo \`kit-auth\`), o cadena vacía si dice "(ninguno)".
- Sin tareas libres: \`sin_tareas: true\`, \`mensaje\` con lo que imprimió el comando, y \`lanzar\` y \`briefs\` vacíos.

## Límites
- Solo corres ese comando y lees la línea "Kit:" de cada brief. No marques tareas como en curso, no edites archivos del plan, no hagas commit, no crees ramas ni worktrees.
- Si necesitas otro comando, detente y repórtalo en \`error\`.

## Verificación
- El comando salió con código 0: \`echo $?\` justo después (en PowerShell, \`$LASTEXITCODE\`).
- \`lanzar\` y \`briefs\` tienen la misma cantidad de elementos y los mismos id.
- Cada brief contiene los títulos \`## Objetivo\` y \`## Si no sabes\`.

## Si no sabes
Si no encuentras el CLI, el comando falla o la salida no es JSON, no inventes tareas: devuelve \`lanzar: []\`, \`briefs: []\` y en \`error\` el mensaje exacto y qué ruta probaste.`
}

// El brief del CLI ya cumple el contrato. Si llegó mutilado, se envuelve con las seis secciones
// y se apunta al archivo que dejó --escribir para que el constructor lo lea completo.
function promptConstructor(t, brief, ola) {
  const nota = `\n\n## Nota del workflow\nCorres dentro de un worktree aislado creado por el workflow. Pásate a la rama ${t.rama} (\`git switch -c ${t.rama}\`) antes de escribir, y haz tu commit solo ahí. No integres, no hagas merge y no pongas tags: eso lo hace el conductor.\n`
  if (tieneContrato(brief)) return brief + nota
  const ruta = t.brief ? `masterplan/${t.brief.replace(/^masterplan\//, '')}` : `masterplan/olas/ola-${ola}/${t.id}.brief.md`
  return `# Constructor · ${t.id} · ${t.titulo || ''}

## Objetivo
Implementar la tarea ${t.id} de plan/tareas.json exactamente como la describe su brief, y dejar su verificación en verde.

## Contexto
- Rama: ${t.rama}. Worktree sugerido por el CLI: ${t.worktree || '(el de esta sesión)'}.
- El brief recibido llegó incompleto. Léelo completo en \`${ruta}\` (dentro de la raíz del proyecto) antes de empezar.
- Lo que sí llegó del brief:
${brief ? brief : '(nada)'}

## Entregable
- Código y prueba solo en los archivos que lista la tarea, la salida real de la verificación en \`masterplan/evidencia/${t.id}.txt\`, y un commit en la rama ${t.rama}.
- Último mensaje: criterios cumplidos, comandos con su código de salida, rama y commit, dudas.

## Límites
- Solo los archivos de la tarea. Sin merge, sin tags, sin tocar la rama principal. Secretos, producción, cobros y mensajes a terceros quedan para la persona.

## Verificación
Corre cada comando de \`verificar\` del brief, en orden; todos deben salir con 0, y pega la salida en la evidencia.

## Si no sabes
Si el brief no se puede leer completo o un criterio es ambiguo, no lo adivines: repórtalo en \`dudas\` con estado "con-dudas". Tras tres intentos fallidos, estado "bloqueada" con el motivo.${nota}`
}

function promptRevision(rol, alcance, ramas, ola, rigor, base) {
  const lista = ramas.map(r => `- ${r.rama} (${r.id}${r.titulo ? ' · ' + r.titulo : ''})`).join('\n')
  const baseTxt = base ? `\`${base}\`` : 'la rama actual del proyecto (`git rev-parse --abbrev-ref HEAD`)'
  const foco = rol === 'seguridad'
    ? 'secretos, `service_role` o VITE_ con secretos en el cliente, autorización, RLS contra masterplan/seguridad.md, inyección, XSS, CORS, webhooks sin firma y dependencias'
    : 'bugs, casos borde, que cada criterio de la tarea se cumpla, alcance (solo los archivos de la tarea) y seguridad básica'
  return `# ${rol === 'seguridad' ? 'Auditar la seguridad' : 'Revisar el código'} de la ola ${ola}

## Objetivo
${rol === 'seguridad' ? 'Auditar' : 'Revisar'} el diff de ${alcance} y devolver PASS o FAIL con hallazgos de severidad BLOCKER, MAJOR o MINOR, cada uno con archivo y línea verificados. Queda terminado cuando leíste el diff completo de cada rama listada. Foco: ${foco}.

## Contexto
- Rigor del proyecto: ${rigor}. Bloquean BLOCKER y MAJOR (con rigor bajo, solo BLOCKER).
- Ramas de la ola (cada una la construyó un constructor aparte, con un commit \`<id>: ...\`):
${lista}
- Para cada rama, el diff es \`git diff $(git merge-base ${baseTxt} <rama>)..<rama>\`, corrido en la raíz del proyecto. Los criterios y specs de cada tarea están en \`masterplan/plan/tareas.json\` y su brief en \`masterplan/olas/ola-${ola}/<id>.brief.md\`.

## Entregable
Un objeto con \`veredicto\` (FAIL si hay algún BLOCKER o MAJOR), \`resumen\` de una o dos líneas y \`hallazgos[]\` con severidad, tarea, archivo, línea y descripción. Sin hallazgos especulativos: si no lo pudiste verificar en el código, no lo reportes como BLOCKER ni MAJOR.

## Límites
- Solo lees: no edites archivos, no hagas commit, no cambies de rama ni integres nada.
- Revisa solo estas ramas; lo que ya existía en la rama base queda fuera.

## Verificación
Cada hallazgo cita un archivo y una línea que existen en el diff de su rama (compruébalo con \`git show <rama>:<archivo>\`). Cuenta de hallazgos por severidad coherente con el veredicto.

## Si no sabes
Si una rama no existe, el diff está vacío o no puedes decidir si algo es un bug, dilo en \`resumen\` y no inventes hallazgos; las ramas que no pudiste revisar van nombradas ahí.`
}

// ---------- utilidades ----------
async function enLotes(thunks, n) {
  const fuera = []
  for (let i = 0; i < thunks.length; i += n) {
    fuera.push(...(await parallel(thunks.slice(i, i + n))))
  }
  return fuera
}
const SENSIBLE = /auth|datos|pagos|secret/i

// ---------- fase 1: Preparar ----------
phase('Preparar')
const prep = await agent(promptPreparar(), {
  label: 'preparar-ola',
  phase: 'Preparar',
  schema: PREPARAR,
  model: 'haiku',
  effort: 'low',
})

if (!prep) return { estado: 'error', motivo: 'El agente de preparación no respondió.' }
if (prep.error) return { estado: 'error', motivo: prep.error }
if (prep.sin_tareas || !prep.lanzar.length) {
  return { estado: 'sin-tareas', mensaje: prep.mensaje || 'No hay tareas libres.' }
}
if (prep.confirmar && !A.autorizado) {
  return {
    estado: 'requiere-confirmacion',
    ola: prep.ola,
    mensaje: `La ola lanza ${prep.lanzar.length} sesiones en paralelo y consume cuota a la vez. Pide la autorización a la persona (masterplan.mjs ola --autorizar) y relanza con args.autorizado = true.`,
  }
}

const rigor = prep.rigor || 'medio'
const ola = prep.ola || A.ola
const tope = Math.max(1, Math.min(TOPE, prep.paralelo_max || TOPE, Number(A.max) || TOPE))
const lote = prep.lanzar.slice(0, tope)
const aplazadas = prep.lanzar.slice(tope).map(t => t.id)
if (aplazadas.length) log(`Tope de ${tope} agentes en paralelo: quedan para otra ejecución ${aplazadas.join(', ')}`)
if ((prep.esperan || []).length) log(`En espera por límite o archivos compartidos: ${prep.esperan.join(', ')}`)
for (const c of prep.conflictos || []) log(`Conflicto de archivos: ${c}`)
log(`Ola ${ola} · ${lote.length} constructor(es) · rigor ${rigor}`)

const briefDe = new Map((prep.briefs || []).map(b => [b.id, b.brief]))

// ---------- fase 2: Construir ----------
phase('Construir')
const construidas = await parallel(lote.map(t => () => {
  const brief = briefDe.get(t.id)
  if (!tieneContrato(brief)) log(`Brief de ${t.id} incompleto: se envuelve con el contrato y se apunta al archivo del brief`)
  return agent(promptConstructor(t, brief, ola), {
    label: `${t.id} ${t.titulo || ''}`.trim(),
    phase: 'Construir',
    agentType: 'masterplan:constructor',
    isolation: 'worktree',
    schema: CONSTRUCTOR,
  })
}))

const tareas = lote.map((t, i) => {
  const r = construidas[i]
  return {
    id: t.id,
    titulo: t.titulo,
    kit: t.kit || '',
    estado: r ? r.estado : 'sin-respuesta',
    rama: (r && r.rama) || t.rama,
    commit: r && r.commit,
    evidencia: (r && r.evidencia) || `masterplan/evidencia/${t.id}.txt`,
    criterios: r && r.criterios,
    verificacion: r && r.verificacion,
    dudas: (r && r.dudas) || [],
  }
})
const listas = tareas.filter(t => t.estado === 'lista')
for (const t of tareas.filter(x => x.estado !== 'lista')) log(`${t.id} no quedó lista (${t.estado}): no entra a revisión`)

// ---------- fase 3: Revisar ----------
phase('Revisar')
const tareasRevision = []
const lanzarRevisor = (rol, alcance, ramas, etiqueta) => () =>
  agent(promptRevision(rol, alcance, ramas, ola, rigor, A.base), {
    label: etiqueta,
    phase: 'Revisar',
    agentType: rol === 'seguridad' ? 'masterplan:auditor-seguridad' : 'masterplan:revisor-codigo',
    schema: REVISION,
  })

if (listas.length) {
  const sensibles = listas.filter(t => SENSIBLE.test(t.kit))
  const todas = (xs) => xs.map(t => ({ id: t.id, titulo: t.titulo, rama: t.rama }))
  // Misma regla que fases/6-construir.md, según el rigor.
  if (rigor === 'alto') {
    for (const t of listas) tareasRevision.push({ rol: 'codigo', ambito: t.id, thunk: lanzarRevisor('codigo', `la tarea ${t.id}`, todas([t]), `codigo ${t.id}`) })
    for (const t of sensibles) tareasRevision.push({ rol: 'seguridad', ambito: t.id, thunk: lanzarRevisor('seguridad', `la tarea ${t.id}`, todas([t]), `seguridad ${t.id}`) })
    tareasRevision.push({ rol: 'seguridad', ambito: 'ola', thunk: lanzarRevisor('seguridad', `la ola ${ola} completa`, todas(listas), 'seguridad ola') })
  } else {
    tareasRevision.push({ rol: 'codigo', ambito: 'ola', thunk: lanzarRevisor('codigo', `la ola ${ola} completa (diff acumulado)`, todas(listas), 'codigo ola') })
    if (rigor === 'bajo') {
      if (sensibles.length) tareasRevision.push({ rol: 'seguridad', ambito: 'ola', thunk: lanzarRevisor('seguridad', `las tareas sensibles de la ola ${ola}`, todas(sensibles), 'seguridad ola') })
    } else {
      for (const t of sensibles) tareasRevision.push({ rol: 'seguridad', ambito: t.id, thunk: lanzarRevisor('seguridad', `la tarea ${t.id}`, todas([t]), `seguridad ${t.id}`) })
    }
  }
} else {
  log('Ninguna tarea quedó lista: no hay nada que revisar')
}
if (listas.length && !tareasRevision.some(x => x.rol === 'seguridad')) log('Rigor y kits de la ola: no hubo tareas de auth, datos, pagos o secretos; sin auditoría de seguridad')

const salidas = await enLotes(tareasRevision.map(x => x.thunk), TOPE)
const revisiones = tareasRevision.map((x, i) => ({
  rol: x.rol,
  ambito: x.ambito,
  veredicto: salidas[i] ? salidas[i].veredicto : 'sin-respuesta',
  resumen: salidas[i] ? salidas[i].resumen : 'El revisor no respondió.',
}))
const hallazgos = salidas
  .map((s, i) => (s ? s.hallazgos.map(h => ({ ...h, rol: tareasRevision[i].rol, ambito: tareasRevision[i].ambito })) : []))
  .flat()
const bloquean = hallazgos.filter(h => h.severidad === 'BLOCKER' || (rigor !== 'bajo' && h.severidad === 'MAJOR'))
const noBloquean = hallazgos.filter(h => !bloquean.includes(h))

// ---------- resultado (la integración la hace el conductor) ----------
return {
  estado: bloquean.length || tareas.some(t => t.estado !== 'lista') ? 'requiere-atencion' : 'lista-para-integrar',
  ola,
  rigor,
  tareas: tareas.map(t => ({ id: t.id, estado: t.estado, rama: t.rama, commit: t.commit, evidencia: t.evidencia, dudas: t.dudas })),
  revisiones,
  bloquean,
  al_backlog: noBloquean,
  aplazadas,
  esperan: prep.esperan || [],
  siguiente: 'El conductor integra en orden de id (git merge --no-ff mp-<id>), corre el gate una vez, pone los tags mp-T* y marca las tareas hechas. Los hallazgos no bloqueantes van a masterplan/backlog.md.',
}
