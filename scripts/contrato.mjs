// Contrato de instrucciones de Masterplan: toda instrucción que Masterplan escribe para otro agente,
// sesión, workflow, /goal o /loop lleva las mismas seis partes. Lo usan el CLI (brief, goal,
// instruccion revisar) y el hook de políticas (revisión antes de despachar un agente).
// Detalle y ejemplos: skills/arquitecto-prompts/SKILL.md.

export const SECCIONES = [
  { clave: 'objetivo', titulo: 'Objetivo', re: /^objetivo\b/i },
  { clave: 'contexto', titulo: 'Contexto', re: /^contexto\b/i },
  { clave: 'entregable', titulo: 'Entregable', re: /^entregable\b/i },
  { clave: 'limites', titulo: 'Límites', re: /^l[ií]mites\b/i },
  { clave: 'verificacion', titulo: 'Verificación', re: /^verificaci[oó]n\b/i },
  { clave: 'sinSaber', titulo: 'Si no sabes', re: /^si no sabes\b/i }
]

export const LARGO_MAX = 16000
export const GOAL_MAX = 4000
const VAGAS = /\b(funciona|se ve bien|queda bien|quedó conectado|está implementado|esta implementado|funcione correctamente|works|looks good|is implemented)\b/i
const ENFASIS = /\b(NUNCA|SIEMPRE|IMPORTANTE|OBLIGATORIO|CR[IÍ]TICO|JAM[AÁ]S|MUST|NEVER|ALWAYS|IMPORTANT|CRITICAL)\b/g
const COMANDO = /`[^`\n]{2,}`|```/

// Parte el texto en secciones de nivel 2 (## Título). Lo que va antes del primer ## es el encabezado.
export function secciones(texto) {
  const partes = {}
  const ls = String(texto || '').replace(/\r\n/g, '\n').split('\n')
  let actual = null
  let enBloque = false
  for (const l of ls) {
    if (/^```/.test(l.trim())) enBloque = !enBloque
    const m = !enBloque && l.match(/^##\s+(.+?)\s*$/)
    if (m) {
      const s = SECCIONES.find(x => x.re.test(m[1]))
      actual = s ? s.clave : null
      if (actual && !(actual in partes)) partes[actual] = []
      continue
    }
    if (actual) partes[actual].push(l)
  }
  return Object.fromEntries(Object.entries(partes).map(([k, v]) => [k, v.join('\n').trim()]))
}

// Revisa una instrucción contra el contrato. Devuelve { ok, faltan, vacias, avisos }.
// ok = están las seis secciones con contenido. Los avisos no bloquean.
export function revisar(texto) {
  const t = String(texto || '')
  const ps = secciones(t)
  const faltan = SECCIONES.filter(s => !(s.clave in ps)).map(s => s.titulo)
  const vacias = SECCIONES.filter(s => s.clave in ps && !ps[s.clave]).map(s => s.titulo)
  const avisos = []
  if (t.length > LARGO_MAX) avisos.push(`mide ${t.length} caracteres (máx. ${LARGO_MAX}): pasa lo largo a un archivo y cita su ruta`)
  if (ps.verificacion && !COMANDO.test(ps.verificacion))
    avisos.push('la Verificación no trae un comando ni una salida concreta entre `comillas invertidas`')
  for (const clave of ['entregable', 'verificacion']) {
    const v = ps[clave] && ps[clave].match(VAGAS)
    if (v) avisos.push(`"${v[0]}" en ${SECCIONES.find(s => s.clave === clave).titulo} no es verificable: di qué comando o salida lo demuestra`)
  }
  const gritos = [...new Set((t.replace(/```[\s\S]*?```/g, '').match(ENFASIS) || []))]
  if (gritos.length) avisos.push(`mayúsculas enfáticas (${gritos.join(', ')}): escribe en tono normal y da el porqué`)
  return { ok: !faltan.length && !vacias.length, faltan, vacias, avisos }
}

export function resumenRevision(r) {
  const lineas = []
  if (r.faltan.length) lineas.push(`Faltan secciones: ${r.faltan.join(', ')}.`)
  if (r.vacias.length) lineas.push(`Secciones vacías: ${r.vacias.join(', ')}.`)
  for (const a of r.avisos) lineas.push(`Aviso: ${a}.`)
  return lineas.join('\n')
}

// Arma una instrucción con las seis partes. `partes` usa las claves de SECCIONES; `titulo` va arriba.
export function componer(titulo, partes) {
  const cuerpo = SECCIONES.map(s => {
    const v = partes[s.clave]
    const texto = Array.isArray(v) ? v.map(x => `- ${x}`).join('\n') : String(v ?? '').trim()
    return `## ${s.titulo}\n${texto}`
  }).join('\n\n')
  return `# ${titulo}\n\n${cuerpo}\n`
}
