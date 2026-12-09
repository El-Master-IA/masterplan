# Fase 3 · Diseñar

Objetivo: la columna vertebral del sistema. Solo se fijan las decisiones que, si se cambian
después, obligan a reescribir. Todo lo demás se deja al constructor.

Antes de empezar dile a la persona cuánto va a tardar (normalmente 10–20 min) y que verás avances.

## 1. Necesidades, proveedores y perfil
- **Necesidades primero, marcas después.** Sigue `conocimiento/proveedores.md`: traduce lo que la
  persona contó a rasgos, guárdalos en `proyecto.json.necesidades` y corre
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" proveedores recomendar`. Supabase y Vercel
  salen solo si ganan para esta necesidad; video, procesos largos, borde, correo, colas, búsqueda o
  IA traen su propia pieza.
- Confirma precios y planes gratis de los elegidos con `masterplan:investigador` y presenta la
  tabla pieza · recomendación · por qué · alternativa. Con el sí, `proveedores recomendar --guardar`.
- Elige el perfil de `conocimiento/perfiles/` que encaje con los proveedores: React + Vite (SPA),
  Next.js (SSR), u otro que pida el repo. El perfil fija el framework; los proveedores fijan dónde
  vive cada pieza.
- Lista las capacidades que el alcance exige: auth, datos, api, frontend, pagos, deploy,
  observabilidad, correo, archivos, video, trabajos en segundo plano, tiempo real, chatbots y
  ventas por chat, IA (modelos de texto e IA generativa de imagen, video y voz). Para cada
  una hay un kit (`masterplan:kit-*`): lee **solo su `SKILL.md`** (decisiones y candados) antes de
  decidirla; `construccion.md` no hace falta en esta fase. Los kits explican el camino con
  Supabase y dicen qué cambia con otros proveedores.
- **Las preguntas de los kits no se hacen una por una.** Toma el "Default recomendado" de cada
  una según el tipo, la audiencia y el rigor del proyecto, y preséntalas todas en un solo bloque
  "Asumí esto" (capacidad · decisión · qué cambiaría). Sube a pregunta únicamente lo que cambia el
  costo mensual, el alcance o el trato de datos personales, dentro del presupuesto de 5 preguntas
  de todo el diseño (regla 2). Cada default va a `decisiones.log` con fuente `default-kit`.
- Revisa `conocimiento/compatibilidad.md`.
- Despacha `masterplan:investigador` en segundo plano con la lista de paquetes del perfil y los SDK
  de los proveedores: devuelve versión estable actual, fuente y fecha. Se usa en la fase 5.

## 1b. Entorno de pruebas y paralelismo
Decide ahora cómo se desarrolla y se prueba, porque de eso depende cuántas tareas pueden correr a la vez:
- **Base de datos en desarrollo.** Pregunta una vez, con recomendación: **local en contenedor si la
  máquina tiene Docker** (`docker --version`): reset en segundos, pruebas en paralelo (una base o
  puerto por worktree) y cero costo. Hospedada solo para preview y producción. Si la persona
  prefiere hospedada: dilo claro ("las tareas que tocan la base irán de a una; las demás en
  paralelo") y no crees bases o ramas de pago extra solo para paralelizar sin su aprobación.
- Guárdalo en `proyecto.json.entorno` (`{ "base": "local|hospedada", "paralelo_base": true|false }`)
  y en `decisiones.log`. El plan de la fase 5 y el conductor de la fase 6 lo respetan.
- Anota los comandos reales (`db:reset`, `db:test`, `test`) en la sección de comandos del
  `CLAUDE.md` del proyecto desde la fase 5; el contrato y la práctica deben coincidir.

## 2. Atributos de calidad
Elige 3 que mandan y uno que se sacrifica (ver `conocimiento/fundamentos.md`): disponibilidad,
seguridad, privacidad, rendimiento, costo, velocidad de cambio, accesibilidad. Escríbelos en
`arquitectura.md`.

## 3. Documentos (usa `plantillas/`)
Dos pasos, no siete en fila:
1. **Tú escribes `arquitectura.md`** (corto: C4, atributos de calidad, estilo, ADR-001). Es lo
   único que todos los demás necesitan leer.
2. **En un solo mensaje, en paralelo:** `masterplan:arquitecto-datos` (datos.md y la parte de RLS
   de seguridad.md) y `masterplan:disenador` (DESIGN.md y EXPERIENCE.md). El diseñador no necesita
   el modelo de datos, solo el brief, el flujo principal y la arquitectura. Mientras trabajan, tú
   escribes `api.md` y las specs.
3. Cuando vuelven, completas `seguridad.md` (amenazas, secretos, privacidad) y cruzas una sola
   vez: cada entidad de `datos.md` aparece en `api.md` y en las pantallas de `EXPERIENCE.md`.

| Documento | Quién | Debe contener |
|---|---|---|
| `masterplan/arquitectura.md` | tú | C4 nivel 1 y 2 en mermaid, atributos de calidad, estilo (monolito modular por defecto), **bases técnicas** (cómo cumple este proyecto cada una de las 8 de `conocimiento/bases-tecnicas.md`, tomando la tabla del perfil), ADR-001 con la decisión más cara de revertir |
| `masterplan/datos.md` | `masterplan:arquitecto-datos` | Entidades, dueño de cada fila (`org_id`/`user_id`), qué pasa al borrar, dinero en enteros, índices por consulta, retención de datos personales |
| `masterplan/seguridad.md` | `masterplan:arquitecto-datos` + tú | Mapa de amenazas (STRIDE corto por capacidad), matriz rol × recurso × acción, políticas RLS por tabla, secretos por entorno, régimen de privacidad (Habeas Data/GDPR) |
| `masterplan/api.md` | tú (con `masterplan:kit-api`) | Contratos por endpoint/función: entrada, salida, errores, auth, límite de uso, idempotencia |
| `masterplan/DESIGN.md` | `masterplan:disenador` | Tokens (color con contraste calculado, tipografía, espacio, radio, sombra, motion), componentes base, lista de "no usar" |
| `masterplan/EXPERIENCE.md` | `masterplan:disenador` | Mapa de pantallas, estados por pantalla (cargando/vacío/error/sin permiso), flujo principal, accesibilidad, textos clave |
| `masterplan/specs/<capacidad>.md` | tú | Requisitos EARS numerados (`AUTH-001`), cada uno verificable |

Regla de silencio cero: cada dimensión queda decidida, pospuesta (Non-Goal) o como pregunta
`[ABIERTA: pregunta — bloquea X]` en el documento.

## 4. Costos
En `arquitectura.md`, tabla de costo mensual a 1× y 10× por servicio y el punto donde el precio
salta. Usa los planes vigentes; si no los verificaste hoy, márcalo "verificar".

## 5. Estructura por módulos
`arquitectura.md` dice dónde vive cada módulo (`raiz_modulos`, por defecto `src/modules`), qué
expone su `index` y cómo se hace cumplir el límite (regla de lint del perfil y
`masterplan.mjs modulo revisar` en CI). Sigue `masterplan:kit-modulos`; las pruebas y el CI salen de
`masterplan:kit-pruebas` y `masterplan:kit-ci`.

## Puerta
- [ ] Los 7 documentos existen y `node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" validar` no
      reporta BLOCKER de estructura
- [ ] `proyecto.json`: `necesidades`, `proveedores`, `perfil`, `capacidades[]`, `calidad`, `fase: 4`
- [ ] Sigue a la fase 4 en esta misma sesión (mismo tramo). Solo si el contexto ya pasó de la
      mitad: `masterplan.mjs relevo 03-disenar` y sesión nueva.
