---
name: kit-modulos
description: >-
  Proyecto segmentado por módulos de negocio con contrato público: cada módulo vive en
  src/modules/<modulo>/ con un index.ts como única puerta, carpetas internas ui, logica y datos y
  su prueba <modulo>.test.ts; lo compartido va en src/shared/; los límites de importación los
  revisa una regla de lint y el subcomando modulo revisar del CLI. Úsala al escribir
  arquitectura.md (fase 3), al planear (fase 5, campo modulo en las tareas) y en tareas con kit
  masterplan:kit-modulos. EN: modular monolith, business modules, public contract, import
  boundaries, src/modules, shared code.
---

# Kit · Módulos

Un módulo es una parte del negocio que se puede explicar sola (clientes, facturación, catálogo).
Tiene una puerta pública, el resto es suyo y puede cambiar sin avisar. Así dos personas o dos
agentes trabajan en módulos distintos sin pisarse, y cambiar un módulo no obliga a revisar todo.

## Cuándo aplica
- En todo proyecto nuevo con más de una capacidad de negocio (casi todos).
- Al escribir `masterplan/arquitectura.md`: la sección "Módulos" sale de este kit.
- En brownfield: cuando el Mapa del repo muestra carpetas por tipo de archivo (`components/`,
  `hooks/`, `utils/`) y todo importa de todo.

## Preguntas de negocio (se asume el default)
| # | Pregunta | Default recomendado | Qué cambia |
|---|---|---|---|
| 1 | "¿Qué partes de tu negocio le explicarías por separado a alguien nuevo (por ejemplo: clientes, facturación, catálogo)?" | Una lista de 3 a 7 áreas, tomada de las capacidades del brief | Cada área es un módulo con ese nombre en kebab-case |
| 2 | "¿Van a trabajar varias personas o agentes a la vez en el producto?" | Sí | Una tarea escribe en un solo módulo; las olas reparten módulos distintos |
| 3 | "¿Alguna parte podría venderse aparte, apagarse o reemplazarse por un servicio externo?" | No en v1 | Sí: esa parte queda con contrato completo y sus tablas solo suyas, para poder sacarla |

## Decisión
| Si… | Entonces… | Por qué |
|---|---|---|
| Hay un concepto del negocio con reglas y datos propios | Es un módulo: `src/modules/<modulo>/` | Quien lo cambia sabe dónde termina su cambio |
| El código lo usan 2 o más módulos y no tiene concepto de negocio (fechas, cliente HTTP, botones genéricos, errores) | Va en `src/shared/` | Compartir lo neutro no crea dependencias entre módulos |
| Un módulo necesita algo de otro | Lo pide por el contrato: `import { x } from '@/modules/otro'` | El index es lo único que el otro promete mantener |
| Dos módulos se piden cosas entre sí | Extrae lo común a un tercer módulo, o únelos si son un solo concepto | Las dependencias forman un árbol sin ciclos |
| Un módulo debe reaccionar a algo de otro sin conocerlo | El emisor exporta una función de suscripción en su contrato | Un sistema de eventos entra solo si un requisito escrito lo pide |
| Una pantalla o ruta junta varios módulos | Vive en `src/app/` y compone los módulos por sus contratos | Los módulos no conocen rutas ni se conocen entre sí por pantalla |
| Otro módulo necesita leer una tabla ajena | La tabla es de un solo módulo; el otro la lee con una función del contrato | Una tabla, un dueño: se puede cambiar su forma sin romper a nadie |
| El módulo es pequeño (pocos archivos) | Crea solo lo que usa: `index.ts` y `logica/`; agrega `ui/` y `datos/` cuando existan | La estructura sigue a lo que hay |
| El `index.ts` exporta más de ~10 cosas o el módulo pasa de ~25 archivos | Divide en dos módulos por concepto | Un contrato grande ya no es una puerta |
| El repo existente usa `features/` u otra carpeta | Renombra a `src/modules/` en una tarea propia antes de sumar módulos nuevos | El CLI y la regla de lint buscan `src/modules/` |

## Estructura de un módulo
```
src/modules/<modulo>/
  index.ts              contrato público: lo único que otros módulos importan
  ui/                   componentes y hooks de pantalla del módulo
  logica/               reglas del negocio, esquemas zod, tipos; sin React ni SDK de la base
  datos/                único lugar del módulo que habla con la base o con un proveedor
  <modulo>.test.ts      prueba del contrato: importa solo desde ./index
```
Dirección de las capas dentro del módulo: `ui → logica → datos` (base B1). `datos/` no importa de
`logica/` ni de `ui/`; `logica/` no importa de `ui/`.

## Cómo se cumple en cada perfil
| Perfil | Entrada y composición | Módulos | Lo compartido |
|---|---|---|---|
| React + Vite + Supabase (`react-vite-supabase-vercel.md`) | `src/app/` (rutas, providers) | `src/modules/` (lo que el perfil llama `features/`) | `src/shared/` (`lib/`, `components/ui`, `env.ts`, cliente de Supabase) |
| Next.js (`nextjs-supabase-vercel.md`) | `src/app/` con páginas finas que solo componen módulos | `src/modules/` | `src/shared/`. Las Server Actions viven en `logica/` del módulo y se exponen por su `index.ts`. Lo que solo corre en servidor (`import 'server-only'`) se expone por una puerta hermana, `index.server.ts`, para que el navegador nunca cargue código de servidor |
| Node en contenedor (`node-railway.md`) | `src/index.ts` arma la app y registra las rutas de cada módulo | `src/modules/` dentro de `api/`; en lugar de `ui/` cada módulo tiene `rutas/` (valida, autoriza, llama a `logica/`) y exporta `registrarRutas(app)` | `src/shared/` (config, errores, logger) |
| Cloudflare (`cloudflare.md`) | `src/worker.ts` monta las rutas de cada módulo | Igual que Node: `rutas/`, `logica/`, `datos/` | `src/shared/`; los bindings (`env.DB`, `env.BUCKET`) solo se usan en `datos/` |

Con las 8 bases (`conocimiento/bases-tecnicas.md`):
- **B1 y B2:** la regla de límites de este kit las hace cumplir. El SDK de la base se importa
  solo en `src/shared/` (donde se crea el cliente, un solo archivo) y en `datos/` de cada módulo.
- **B3 y B5:** `src/shared/env.ts` y `src/shared/errores.ts` son lo primero que entra en `shared`.
- **B4:** los esquemas zod de entrada de un módulo se exportan en su contrato.
- **B7:** cada módulo trae su `<modulo>.test.ts` desde la tarea que lo crea.

## El campo `modulo` en el plan
Toda tarea de `plan/tareas.json` que escribe en `src/modules/<m>/` lleva `"modulo": "<m>"` (el mismo
nombre de la carpeta). Una tarea toca un solo módulo; si el cambio cruza dos, se parte en dos
tareas y la segunda `depende` de la primera. Las tareas de `src/shared/` y `src/app/` no llevan
`modulo`.

## Comandos del CLI
- `modulo nuevo <nombre>`: crea el esqueleto del módulo (index, carpetas y su prueba).
- `modulo revisar`: sale 1 si un archivo importa la parte interna de otro módulo.
Se ejecutan con el CLI copiado a `masterplan/bin/` en la fase 5; el script `mp:modulos` del proyecto
corre `modulo revisar`. Este kit no los reimplementa.

## Candados
| Código | Regla | Cómo se verifica |
|---|---|---|
| MOD-01 | Cada módulo vive en `src/modules/<nombre-en-kebab-case>/` y tiene `index.ts` en su raíz | `modulo revisar` y listado de carpetas |
| MOD-02 | Ningún archivo fuera de un módulo importa de sus carpetas internas; solo de `@/modules/<modulo>` | `modulo revisar` (sale 1) y la regla de lint de límites |
| MOD-03 | `index.ts` exporta nombres explícitos; no usa `export *` hacia carpetas internas | grep de `export \*` en `src/modules/*/index.ts` |
| MOD-04 | Las dependencias entre módulos no forman ciclos | herramienta de ciclos en CI (madge o dpdm; verifica la versión con masterplan:investigador) |
| MOD-05 | `src/shared/` no importa de ningún módulo | regla de lint por carpeta |
| MOD-06 | Dentro de un módulo la dirección es `ui → logica → datos`; `datos/` no importa de `logica/` ni de `ui/` | regla de lint por carpeta (B1) |
| MOD-07 | El SDK de la base y las tablas del módulo se tocan solo en su `datos/`; el cliente se crea en `src/shared/` | regla de lint (B2) y grep de `.from(` fuera de `datos/` |
| MOD-08 | Cada módulo tiene `<modulo>.test.ts` que importa solo desde `./index` y cubre cada función pública | archivo presente y `npm test` en verde |
| MOD-09 | El contrato (funciones, tipos, esquemas de entrada, tablas propias, de qué módulos depende) está en el encabezado de `index.ts` y en la tabla "Módulos" de `arquitectura.md` | `masterplan:revisor-plano` en la fase 5; `masterplan:revisor-codigo` en cada tarea |
| MOD-10 | Toda tarea que escribe en `src/modules/<m>/` lleva `"modulo": "<m>"` | `masterplan:revisor-plano` sobre `plan/tareas.json` |
| MOD-11 | `modulo revisar` forma parte del gate (`plan/gate.md`) y de la integración continua | `plan/gate.md` y el workflow de `masterplan:kit-ci` |

## Construcción
Archivos, pasos del plan, pruebas obligatorias, lista de producción y trampas están en
`construccion.md` (junto a este archivo). La regla de lint de referencia está en
`skills/kit-modulos/ejemplo-limites.eslint.mjs`. Lo lee quien planea (fase 5) y quien construye
(fase 6); para decidir en la fase 3 basta este archivo.
