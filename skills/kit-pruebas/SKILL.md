---
name: kit-pruebas
description: >-
  Estrategia de pruebas desde la primera tarea: qué se prueba en cada capa (unitarias en la lógica,
  integración contra la base real local, contrato en cada borde, aislamiento entre clientes y un
  e2e mínimo del flujo que cuesta dinero), datos de prueba con fábricas y semilla determinista,
  reloj y red de terceros simulados, pruebas independientes del orden, pruebas inestables en
  cuarentena y una prueba por cada bug corregido. Úsala al escribir arquitectura.md (fase 3), al
  planear (fase 5) y en tareas con kit masterplan:kit-pruebas. EN: test strategy, unit,
  integration, contract tests, e2e minimum, test data, factories, flaky tests, Vitest, Playwright.
---

# Kit · Pruebas

Las pruebas existen para poder cambiar el producto sin miedo. Se escriben pocas por capa, rápidas,
independientes entre sí y con datos que cada prueba crea para ella. El comando `npm test` pasa
desde la primera tarea (base B7).

## Cuándo aplica
- Siempre: el esqueleto de la primera ola deja el comando de pruebas corriendo con una prueba real.
- Al escribir `masterplan/arquitectura.md`: la sección "Pruebas" sale de este kit.
- En brownfield: cuando el repo no tiene pruebas, tiene pruebas que se saltan (`skip`) o tiene
  pruebas que solo pasan en la máquina de una persona.

## Preguntas de negocio (se asume el default)
| # | Pregunta | Default recomendado | Qué cambia |
|---|---|---|---|
| 1 | "¿Qué tiene que funcionar sí o sí para que no pierdas plata ni clientes?" | El flujo principal del brief, el login y el cobro si existe | Esa lista es la de los e2e; todo lo demás se prueba por debajo |
| 2 | "¿Cuánto estás dispuesto a esperar por las pruebas antes de mezclar un cambio?" | Hasta 10 minutos en total | Presupuesto de tiempo: lo lento (e2e completo) se mueve a la rama principal o a la noche |
| 3 | "¿Tienes datos reales de clientes que sirvan para probar?" | No: datos inventados siempre | Fábricas y semilla sintéticas; ninguna copia de producción llega a un entorno de pruebas |

## Decisión
| Si se prueba… | Tipo | Con qué | Qué verifica |
|---|---|---|---|
| Una regla del negocio sin base ni red (cálculos, estados, validaciones) | Unitaria | Vitest, sin simulaciones | Entradas y salidas de `logica/` |
| Una función que lee o escribe en la base | Integración | Vitest contra la base local real (`supabase start` o un Postgres de pruebas) | Consulta, migración y política juntas |
| Un componente con interacción | Integración de interfaz | Testing Library, consultas por rol y texto accesible | Lo que ve y hace la persona |
| Un endpoint, Edge Function, Server Action o webhook | Contrato | Vitest llamando por HTTP o directo a la función | Entrada inválida, sin permiso, caso feliz y forma del error (B4, B5) |
| Que un cliente no ve datos de otro | Aislamiento | Dos usuarios reales y un anónimo (`masterplan:kit-datos`) | RLS o autorización de la API |
| Que un módulo cumple lo que promete | Contrato de módulo | `<modulo>.test.ts` que importa solo el `index.ts` (`masterplan:kit-modulos`) | La puerta pública |
| Un flujo completo que cuesta dinero si falla | e2e | Playwright contra la app construida | Login, flujo principal, cobro |
| Una llamada a un tercero (pagos, correo, IA) | Doble en el borde | Servidor falso o respuesta grabada con la forma real del tercero | Tu código, no el del tercero |
| Algo que depende de la hora o del azar | Inyección | Reloj y generador recibidos como parámetro; `vi.useFakeTimers` en lo demás | Resultado repetible |
| Un bug que ya ocurrió | Regresión | La prueba más baja posible que lo reproduce | Que no vuelva |

Proporción de partida: muchas unitarias, una buena capa de integración y contrato, pocos e2e (5 o
menos al inicio). Cuando una prueba e2e falla por algo que una unitaria habría atrapado, baja esa
verificación de capa.

## Qué se simula y qué no
- Se simula lo que está fuera de tu control: red de terceros, reloj, azar, correo, cobros.
- Se usa real lo que es tuyo: tu base local con tus migraciones, tus módulos, tus esquemas.
- Un doble tiene la forma del contrato real (tipo o esquema zod compartido); cuando el contrato
  cambia, el doble deja de compilar.

## Datos de prueba
- **Fábricas** en `tests/fabricas/`: una función por entidad que devuelve un objeto válido con
  valores únicos (id, correo) y acepta cambios (`crearFactura({ total: 0 })`).
- **Cada prueba crea sus datos** y no lee los de otra. La semilla (`supabase/seed.sql`) trae lo
  mínimo común: dos organizaciones, tres usuarios y roles (`masterplan:kit-datos`).
- **Sintéticos siempre:** nombres, correos y documentos inventados con dominio de prueba
  (`@prueba.test`). Sin copias de producción ni datos personales reales.
- **Limpieza:** la prueba borra lo que creó, o corre en una transacción que se revierte, o usa una
  organización nueva por prueba.
- **Usuarios de e2e:** sembrados con credenciales de prueba guardadas en la configuración de CI;
  la sesión se reutiliza entre pruebas con el estado de sesión de Playwright.

## Cómo se cumple en cada perfil
| Perfil | Unitarias e integración | Contrato | e2e |
|---|---|---|---|
| React + Vite + Supabase (`react-vite-supabase-vercel.md`) | Vitest + Testing Library; la base es `supabase start` | Edge Functions con `supabase functions serve` y `tests/contrato/` (`masterplan:kit-api`) | Playwright sobre `vite preview` |
| Next.js (`nextjs-supabase-vercel.md`) | Vitest para `logica/` y componentes de cliente; las Server Actions se llaman como funciones con la base local | Route handlers y actions con entrada inválida | Playwright sobre `next start` |
| Node en contenedor (`node-railway.md`) | Vitest sobre `logica/`; integración con la app en memoria y un Postgres de pruebas | La app se llama por `fetch` o supertest, sin levantar el puerto | Solo si hay frontend propio; si no, el contrato cubre el flujo |
| Cloudflare (`cloudflare.md`) | Vitest; los bindings se simulan con el entorno local de Workers que indique `masterplan:investigador` | Hono se prueba llamando a `app.request` | Playwright sobre el entorno local |

Con las bases (`conocimiento/bases-tecnicas.md`):
- **B4:** todo borde tiene su prueba de entrada inválida.
- **B5:** una prueba comprueba la forma del error.
- **B7:** el comando existe y pasa desde la ola del esqueleto, y cada tarea escribe su prueba antes
  de implementar.

## Candados
| Código | Regla | Cómo se verifica |
|---|---|---|
| PRU-01 | `npm test` existe, corre al menos una prueba real y sale 0 desde la ola del esqueleto (B7) | `plan/gate.md` y salida de la tarea del esqueleto |
| PRU-02 | Cada criterio `CUANDO … EL SISTEMA DEBE …` de una tarea tiene una prueba, escrita antes de implementar y vista fallar primero | evidencia de la tarea (salida roja y luego verde) y `masterplan:revisor-codigo` |
| PRU-03 | Todo borde (endpoint, Edge Function, Server Action, webhook, formulario) tiene una prueba de contrato con entrada inválida | archivo presente por borde y `npm test` |
| PRU-04 | Las pruebas de integración usan la base real local; ninguna simula el cliente de datos de tu propio código | grep de `vi.mock` sobre `@supabase`, `drizzle` y `datos/` |
| PRU-05 | Las pruebas son independientes: pasan en cualquier orden y cada una crea sus datos | `npx vitest run --sequence.shuffle` en verde (verifica la opción con masterplan:investigador) |
| PRU-06 | Reloj, azar y red de terceros están simulados; ninguna prueba llama a un tercero real | grep de URLs externas en `tests/` y CI sin secretos de terceros |
| PRU-07 | Los datos de prueba son sintéticos; ningún dato personal real ni copia de producción en el repo ni en CI | revisión del `seed.sql`, `tests/fabricas/` y `masterplan:auditor-seguridad` |
| PRU-08 | Los e2e cubren solo los flujos listados en `e2e/flujos.md`, con selectores por rol o texto accesible | `e2e/flujos.md` contra los archivos `*.spec.ts` |
| PRU-09 | Una prueba inestable se arregla o pasa a cuarentena con fecha, dueño y causa; los reintentos automáticos no ocultan fallos en `main` | grep de `.skip` y de `retries` en la configuración |
| PRU-10 | Las pruebas de aislamiento (`masterplan:kit-datos`) y de contrato corren en CI | workflow de `masterplan:kit-ci` |
| PRU-11 | Cada bug corregido deja una prueba que falla sin el arreglo | el diff del arreglo incluye la prueba y `masterplan:revisor-codigo` lo comprueba |
| PRU-12 | El presupuesto de tiempo de las pruebas está escrito en `arquitectura.md` y se mide en CI | duración de la última corrida de CI |

## Construcción
Archivos, pasos del plan, pruebas obligatorias, lista de producción y trampas están en
`construccion.md` (junto a este archivo). Lo lee quien planea (fase 5) y quien construye (fase 6);
para decidir en la fase 3 basta este archivo.
