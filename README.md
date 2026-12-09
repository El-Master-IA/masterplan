# Masterplan

**De la idea a un SaaS en producción, con bases sólidas.** Un plugin gratis para Claude Code que te
entrevista, diseña el frontend, el backend, los datos, las APIs y la seguridad, construye paso a
paso con un agente por tarea, audita, publica y mantiene tu proyecto. En español.

Un kit de [El Máster IA](https://www.elmasteria.com/lab/masterplan) por
Alexander Cast.

---

## Instalar

En una terminal con Claude Code:

```
/plugin marketplace add El-Master-IA/masterplan
/plugin install masterplan@el-master-ia
```

Desde la shell:

```bash
claude plugin marketplace add El-Master-IA/masterplan
claude plugin install masterplan@el-master-ia
```

En la app de escritorio (pestaña Code): botón **+** junto al campo de texto → **Plugins** →
**Add marketplace** con `El-Master-IA/masterplan` → **Add plugin**.

> **¿Ya lo tenías instalado?** La organización de GitHub cambió de `La-Boveda-del-Master` a `El-Master-IA` y el
> marketplace ahora se llama `el-master-ia`. Agrega el marketplace nuevo con los comandos de arriba, instala
> `masterplan@el-master-ia` y quita el viejo: `claude plugin uninstall masterplan@la-boveda-del-master` y
> `claude plugin marketplace remove la-boveda-del-master`.

**Necesitas:** Claude Code reciente, Node.js 20 o superior y git. Para construir el SaaS: una
cuenta en los servicios que te recomiende para tu proyecto (te dice cuáles y cuándo).

## Lo nuevo en 3.1: el plano se sostiene solo

- **Camino arquitecto:** `/masterplan:empezar --solo-plano` hace la entrevista, el diseño y las
  puertas, y entrega `masterplan/plano/`: un `PLANO.md` con todo lo decidido y el orden de
  construcción, `PROMPTS.md` con los prompts para pegar, la lista de tareas y una copia segura de la
  configuración. Se construye en una **sesión nueva**, en Claude Code o en cualquier otra IA, sin
  el plugin.
- **Constructor literal:** quien construye no rodea los defectos del plano ni rellena huecos;
  se detiene y cuenta **desviaciones** y **adivinanzas** (`masterplan.mjs registro`). Cada una se
  corrige en el plano, no solo en el código.
- **Prueba a ciegas:** otra sesión, sin contexto y sin el plugin, construye el proyecto de ejemplo
  (`examples/contador`) solo con el plano. Lo que encontró cada ciclo se volvió una regla:
  `docs/medicion-3.1.md`.
- **Errores conocidos del plano revisados por máquina** (`validar`, PL-01 a PL-10): conteos que no
  cuadran, un dato con dos valores, pruebas de error frágiles, `.gitignore` tardío, partes NO APLICA
  de las que algo depende, verificaciones que piden lo que solo deja el checkpoint, archivos
  ignorados o que nadie crea, saltos de línea sin fijar (PL-10).
- **`cierre`:** corre el gate en una copia limpia del repositorio, para que lo que solo funciona
  en tu carpeta salga antes de que lo descubra otra persona.
- **`salida <código> -- <comando>`:** prueba que un comando falla con el código exacto, igual en
  bash, zsh y PowerShell, sin comillas que frenen los controles de permisos.
- **Versiones al día:** `/masterplan:seguir versiones` vuelve a consultar npm, PyPI y crates.io y
  dice qué cambió, qué rompe y qué está deprecado; `--aplicar` escribe solo lo que no rompe.
- **Te avisa antes de esperar:** cuánto tarda cada tramo largo antes de empezarlo.
- **Prompts listos para copiar** para instalar, empezar, construir en cualquier IA, seguir otro día
  y destrabar una verificación: `docs/prompts.md`.

## Lo nuevo en 3.0

- **Cuatro comandos:** `empezar`, `seguir`, `cambio` y `auditar`. Estado, olas, relevo y piloto
  automático son opciones de `seguir` (`/masterplan:seguir ola`, `/masterplan:seguir estado`…).
- **Plan de trabajo desde la primera sesión:** al cerrar el alcance recibes `masterplan/PLAN.md`
  con objetivo, fuera de alcance, módulos, hoja de ruta con tiempos y el siguiente paso. Se
  actualiza solo al cerrar cada fase y cada ola.
- **Proyecto por módulos:** cada parte del negocio vive en `src/modules/<módulo>` con una sola
  puerta pública y su prueba. `modulo revisar` falla el CI si un módulo se mete en las tripas de otro.
- **Instrucciones con contrato:** todo lo que Masterplan le pasa a otro agente lleva objetivo,
  contexto, entregable, límites, verificación y qué hacer si no sabe. Un hook lo revisa antes de
  que salga.
- **Meta de ola:** con `goal <n> --activar`, la sesión no se detiene hasta que la ola está en verde
  de verdad (tareas hechas y gate en 0), y se suelta sola ante un bloqueo o algo que solo tú decides.
- **Workflow de ola** (`/masterplan:ola-workflow`), **panel con avance por módulo** y avisos.
- **Kits nuevos:** módulos, pruebas y CI.
- **Otras herramientas:** `exportar` deja el proyecto listo para seguir en Codex, Antigravity,
  Gemini CLI, Grok Build (antes Cursor) o Hermes (`AGENTS.md`, skills estándar y el CLI).
- **Al instalar eliges** cómo te habla, el rigor por defecto, si el contrato avisa o bloquea y
  cuántas tareas corren en paralelo (`/config` para cambiarlo).

## Empezar

Abre Claude Code en una carpeta vacía (o en tu proyecto existente) y cuéntale tu idea con tus palabras:

```
Quiero construir un sistema de citas para barberías. Hoy los clientes escriben por WhatsApp y se cruzan las horas.
```

(El atajo es `/masterplan:empezar <tu idea>`; con `--rapido` son solo 3 preguntas y defaults declarados.)

Al cerrar el alcance te entrega el **plan de trabajo** (`masterplan/PLAN.md`): qué se construye,
qué no, en qué módulos, en qué orden y cuánto falta. Lo ves en cualquier momento con
`/masterplan:seguir estado`.

Masterplan lee primero lo que ya hay, te hace **una pregunta a la vez** con su recomendación y
avanza por fases, agrupadas en cuatro tramos: definir, diseñar y aprobar, construir y publicar.
Dentro de un tramo sigue en la misma conversación; al cerrarlo te pide seguir en una **sesión
nueva** diciéndole:

```
Sigamos con mi proyecto.
```

Así ninguna conversación carga todo el proyecto.

## Editar o agregar algo

En un proyecto que ya existe, dilo con tus palabras:

```
Agrégale un filtro por fecha a la lista de citas.
```

(El atajo es `/masterplan:cambio`.) El tamaño del cambio decide cuánto proceso lleva. Uno
**pequeño** (un campo, un filtro, un texto, un bug acotado) se construye, se prueba y se revisa en
la misma sesión. Uno **mediano** lleva sus requisitos y tareas, sin rediseñar. Solo uno **grande**
(una capacidad nueva, otro modelo de datos) repite diseño, puertas y plan. Lo que toca datos de
personas, permisos, login o pagos nunca va por el carril rápido, y publicar siempre te pide
confirmación.

## Auditar un proyecto que ya tienes

¿Ya construiste algo (con Lovable, Bolt, v0, Cursor o a mano) y quieres saber si aguanta clientes
reales? Abre Claude Code en la carpeta del proyecto y dile:

```
Audita mi proyecto con Masterplan. Lo hice con Lovable y ya tiene clientes. Me preocupa que se vean los datos de otros.
```

(El atajo es `/masterplan:auditar`.) Masterplan mapea el repo y corre tres auditores en paralelo
(seguridad, experiencia y bases técnicas) sin cambiar nada. Te entrega un informe con el veredicto
("¿se puede usar con clientes hoy?"), los 5 riesgos más graves en palabras simples y un plan de
arreglos en olas. Después tú decides: arreglar, seguir construyendo con Masterplan o dejarlo
registrado.

## Cómo trabaja

| Fase | Qué pasa | Para pasar a la siguiente |
|---|---|---|
| 0 · Contexto | Lee tu carpeta, tu repo o tus documentos antes de preguntar | Contrato del proyecto creado |
| 1 · Descubrir | Qué construyes, para quién, en qué etapa | Tipo de producto confirmado |
| 2 · Recortar | Tres versiones de tu idea y lo que v1 NO hace | MVP firmado y 5 Non-Goals |
| 3 · Diseñar | Arquitectura, datos, API, seguridad, DESIGN.md y EXPERIENCE.md | Ninguna decisión en silencio |
| 4 · Puertas | Preguntas abiertas, pre-mortem y revisión del plano por agentes que no participaron en el diseño | Tu "sí" explícito |
| 5 · Planear | Primero el esqueleto que corre con las bases técnicas; después tareas con criterio verificable, comando de prueba y punto de retorno | Plan validado |
| 6 · Construir | Un agente por tarea, revisor de código, políticas de seguridad activas | Todas las tareas en verde |
| 7 · Publicar | Auditoría de seguridad, de experiencia y de bases técnicas, preview, producción con tu confirmación | Sin hallazgos críticos |
| 8 · Operar | Specs vivas, cambios según su tamaño, detector de desvíos en CI | El plano describe el sistema real |

En todo el diseño te hace como máximo 5 preguntas; lo demás lo decide con el default de tu tipo de
producto y te lo muestra en un bloque "Asumí esto" que corriges en una línea.

## Qué trae

- **Skill principal** `masterplan` con las 9 fases, 6 tipos de producto (SaaS, sitio, API,
  herramienta interna, bot, app con IA) y 4 perfiles de stack (React + Vite, Next.js, API Node en
  contenedor, todo en Cloudflare).
- **Catálogo de 152 herramientas en 26 categorías** con su especialidad, cuándo usarlas y cuándo
  no, plan gratis, si permite uso comercial, presencia en Latinoamérica, fuente oficial y fecha de
  verificación: hosting (Vercel, Netlify, Cloudflare), backend (Railway, Render, Fly.io, Cloud Run,
  VPS con Coolify), bases de datos (Supabase, Neon, D1, Turso, MongoDB…), login (Supabase Auth,
  Clerk, Better Auth, WorkOS…), archivos (R2, Bunny Storage, S3…), video (Bunny Stream, Mux,
  Cloudflare Stream…), imágenes, correo, WhatsApp y SMS (Meta, Zernio, 360dialog…), chatbots y
  ventas por chat (Pancake, Botcake, LucidBot, ManyChat, Wati, Kommo, Chatwoot…), tiempo real,
  colas y cron, búsqueda, vectores, modelos de IA, IA generativa de imagen, video y voz (fal,
  Replicate, Higgsfield, Magnific, Google Nano Banana y Veo, FLUX, Ideogram, Runway, Luma, Kling,
  ElevenLabs, HeyGen…), observabilidad, analítica, CMS, pagos, automatización y más.
- **Recomendador:** describes lo que necesitas y elige la herramienta por categoría con sus
  razones, alternativas y descartes; prefiere menos proveedores, respeta tu presupuesto y si el plan
  gratis permite uso comercial, y nunca propone servicios cerrados.
- **10 kits por capacidad:** datos (migraciones, aislamiento entre clientes y sus tests), auth
  (organizaciones, roles, invitaciones), API (contratos, rate limiting, webhooks), frontend (design
  system, estados, accesibilidad, rendimiento), media (archivos, video e imágenes), trabajos en
  segundo plano (colas, cron, procesos largos), IA generativa (créditos, cola, tope de gasto,
  licencia comercial), pagos para Latinoamérica (Mercado Pago, Wompi con
  PSE/Nequi, Stripe donde aplica, Paddle), deploy en cualquier proveedor y observabilidad.
- **Auditor** para cualquier proyecto, hecho con Masterplan o no, con tres notas que nunca se mezclan: Seguridad, Calidad de experiencia y Bases técnicas.
- **Bases técnicas desde la primera ola:** capas con una sola dirección, una sola puerta a los
  datos, configuración validada, contratos en el borde, un solo formato de error, tipos
  estrictos, pruebas y CI. La primera ola deja un esqueleto que ya corre de punta a punta, y las
  reglas se comprueban con lint y con el validador, no con buena voluntad.
- **12 agentes, uno por tipo de tarea:** explorador, investigador de versiones, arquitecto de
  datos, diseñador, revisor del plano, crítico del diseño, constructor, revisor de código, auditor de seguridad,
  auditor de frontend, auditor de bases técnicas y desplegador.
- **Comandos (4):** `/masterplan:empezar [--rapido]`, `/masterplan:seguir [estado | ola | relevo | auto]`,
  `/masterplan:cambio` y `/masterplan:auditar`. Workflow: `/masterplan:ola-workflow`.
- **Piloto automático (1.5):** `/masterplan:seguir auto` permite que Masterplan siga solo, sesión tras sesión, hasta terminar; se detiene ante producción, cobros, mensajes, borrados, cuentas y llaves.
- **Velocidad (2.0):** cuatro tramos de sesión en vez de un relevo por fase, kits en dos mitades
  (decidir y construir), agentes de diseño y de revisión en paralelo, el brief de cada tarea trae
  lo que necesita de su kit y `estado` muestra cuánto tomó cada fase.
- **Rigor (1.4):** `rigor` bajo/medio/alto por proyecto, plan en cortes verticales con un primer
  hito visible antes de la mitad, olas en paralelo en sesiones propias y relevos autogenerados.
- **Políticas de seguridad (hooks)** que bloquean mientras se escribe: la llave `service_role` en el
  navegador, secretos con prefijo `VITE_`, llaves escritas en el código, escribir `.env`, push
  forzado, `db reset` contra una base remota. Y avisan: tablas sin RLS, webhooks sin firma,
  migraciones editadas, HTML sin sanitizar. Solo actúan en carpetas con un proyecto Masterplan.
- **Conexiones (MCP) listas:** Supabase (solo lectura), Vercel, Context7 (documentación al día) y
  Playwright (pruebas de interfaz). Supabase y Vercel te piden iniciar sesión la primera vez.
- **CLI sin dependencias** `scripts/masterplan.mjs`: `estado`, `plan`, `modulo`, `fase`, `reglas`, `validar`,
  `tarea`, `ola`, `brief`, `goal`, `instruccion`, `auditoria`, `deriva`, `cambio`, `relevo`, `auto`, `buzon`,
  `exportar`, `pgtap-resumen` y `proveedores` (`recomendar`, `lista`, `ver`, `validar`). `ayuda` los explica.

## Usarlo en otras herramientas

La forma más corta: `/masterplan:empezar --solo-plano` o, con un proyecto ya planeado,
`/masterplan:seguir plano`. Abre una sesión nueva en la carpeta del proyecto, en la herramienta que
quieras, y pega el prompt 1 de `masterplan/plano/PROMPTS.md`.

Para seguir trabajando con las skills y el CLI de Masterplan en otra herramienta:

Masterplan nace en Claude Code, pero el proyecto que construye se puede seguir en otras. Desde la
raíz del proyecto:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/masterplan.mjs" exportar
```

(Sin Claude Code: clona este repo y corre `node <repo>/scripts/masterplan.mjs exportar`.) Deja un
`AGENTS.md` (Codex, Antigravity, Grok Build, Hermes), un `GEMINI.md` (Gemini CLI), las skills en
`.agents/skills/` y el CLI en `masterplan/bin/`. Lo que en Claude Code garantizan los hooks, en
las demás lo hacen cumplir los comandos del CLI y el CI. Detalle y fuentes: `docs/portabilidad.md`.

## Elegir herramientas

Masterplan no asume Supabase + Vercel. En la fase 3 traduce lo que cuentas a necesidades y
recomienda pieza por pieza. Puedes probarlo solo:

```bash
node scripts/masterplan.mjs proveedores recomendar --rasgos ssr,postgres,auth-orgs,video-vod,correo-transaccional,pagos-latam
```

Una plataforma de cursos sale con Supabase (datos y login), Bunny Stream (video), Resend (correo)
y Mercado Pago (pagos). Una API con procesos largos sale con un servidor en contenedor (Railway o
Coolify), Inngest o BullMQ para las colas y Postgres. Un sitio barato y global sale entero en
Cloudflare. Una tienda que vende por WhatsApp e Instagram sale con Pancake + Botcake (misma
empresa, se integran); una app que genera fotos y videos de producto sale con fal (muchos modelos
en un API) más una cola y almacenamiento propio. Antes de proponerlo, un agente confirma precios
y planes de ese día.

## Sesiones conectadas (mod)

Masterplan trae un **mod** que conecta las sesiones del mismo proyecto:

- Cada sesión se registra con su fase y su ola de trabajo.
- Las sesiones se mandan mensajes en vivo; si la otra no está abierta, el mensaje queda en un
  buzón y lo recibe al arrancar.
- Un panel (`/masterplan-panel`) y una banda sobre el campo de texto muestran fase, tareas,
  sesiones y mensajes.

Los mods de Claude Code están en acceso anticipado. Para activarlos en un plugin instalado, agrega
esto a `~/.claude/settings.json` y reinicia:

```json
{ "env": { "CLAUDE_CODE_ENABLE_FUNCTION_HOOKS": "1" } }
```

Sin el mod, todo funciona igual: los relevos viven en `masterplan/relevos/` y los mensajes en
`masterplan/buzon/` (con `node masterplan.mjs buzon`).

## Lo que deja en tu proyecto

```
masterplan/
  proyecto.json        contrato único: tipo, stack, capacidades, versiones, fase, aprobaciones
  decisiones.log       cada decisión con su fecha y su razón
  arquitectura.md · datos.md · seguridad.md · api.md · DESIGN.md · EXPERIENCE.md
  specs/  cambios/     requisitos vivos y los cambios que los actualizan
  plan/tareas.json     tareas en olas, con criterio, verificación y punto de retorno
  relevos/  buzon/  evidencia/  auditoria/
CLAUDE.md · AGENTS.md  instrucciones cortas para quien construya después
```

## Preguntas frecuentes

**¿Tengo que saber programar?** No. Por tu primera respuesta decide si te habla en lenguaje de
negocio o técnico, te dice cuál eligió y puedes cambiarlo cuando quieras ("háblame más técnico").

**¿Funciona con un proyecto que ya tengo?** Sí. Lee tu repo, respeta tus convenciones y diseña
solo el cambio.

**¿Me cobra algo?** El plugin es gratis (MIT). Los servicios que elijas tienen sus propios planes:
te dice cuáles tienen plan gratis, si ese plan permite cobrar a tus clientes y el costo a 1× y a 10×
antes de construir.

**¿Publica solo a producción?** Nunca. Publicar, cobrar de verdad o borrar datos siempre espera tu
confirmación. Los secretos los escribes tú en `.env`; jamás te los pide por el chat.

## Desarrollo

```bash
npm test                                      # pruebas de los scripts y las políticas
claude plugin validate .claude-plugin/plugin.json
claude --plugin-dir .                         # probar el plugin desde esta carpeta
```

## Créditos

Masterplan se construyó con apoyo del trabajo de **Enrique Rocha** ([tododeia.com](https://www.tododeia.com)
· [@soyenriquerocha](https://www.instagram.com/soyenriquerocha/)), que publica sus plugins de Claude Code
con licencia MIT. Antes de armarlo estudiamos sus repos y adaptamos varias ideas. Esto es lo que
tomamos y de dónde:

| Repo de Enrique Rocha | Lo que tomamos |
|---|---|
| [the-architect](https://github.com/Hainrixz/the-architect) | La maqueta de todo: entrevistar, diseñar y escribir un plano que otra sesión construye, con Non-Goals, preguntas abiertas, pre-mortem y criterios EARS con un comando de verificación por paso |
| [claude-seo-ai](https://github.com/Hainrixz/claude-seo-ai) | El "kit de auditor": esquema de hallazgos, dos notas, un solo escritor, arreglos solo con permiso y comparar auditorías |
| [agente-pagokit](https://github.com/Hainrixz/agente-pagokit) | Validadores que bloquean mientras se escribe, con una excepción que queda registrada |
| [all-deploy](https://github.com/Hainrixz/all-deploy) | Reglas duras de publicación: vista previa, chequeo de salud y producción, y bloquear si un chequeo no puede correr |
| [claude-db](https://github.com/Hainrixz/claude-db) | La guardia sobre SQL, la severidad con nivel de confianza y la "siguiente acción más pequeña" |
| [cyber-neo](https://github.com/Hainrixz/cyber-neo) (autor mhenry, publicado por Tododeia) | La auditoría de solo lectura por dominios en paralelo y la tabla de atajos que no se deben tomar |
| [claude-webkit](https://github.com/Hainrixz/claude-webkit) | Los puntos de decisión contados y las reglas de diseño negativas verificables |

Lo que cambiamos aquí: construir con un agente por tarea, publicar y mantener, los kits por tipo de
proyecto, los relevos entre sesiones, el validador del plano y un motor común para auditar
seguridad, datos, accesibilidad y rendimiento. Si te sirve Masterplan, mira también el trabajo de
Enrique.

## Licencia

MIT © 2026 Alexander Cast · El Máster IA, con el crédito a Enrique Rocha de arriba. Ver [LICENSE](LICENSE).
