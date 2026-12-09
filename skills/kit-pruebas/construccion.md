# Kit · pruebas · construcción

Segunda mitad del kit `masterplan:kit-pruebas`. Las decisiones y los candados están en `SKILL.md`.

## Archivos que produce
```
vitest.config.ts                      entorno por tipo de prueba, alias `@`, archivo de arranque
tests/setup.ts                        arranque común: variables de prueba, limpieza de simulaciones
tests/fabricas/<entidad>.ts           una fábrica por entidad, con valores únicos
tests/ayudas/                         cliente autenticado, reloj fijo, servidor falso del tercero
tests/contrato/*.test.ts              un archivo por borde (kit-api)
tests/rls/aislamiento.test.ts         dos usuarios y un anónimo (kit-datos)
src/modules/<modulo>/<modulo>.test.ts prueba del contrato del módulo (kit-modulos)
playwright.config.ts                  arranca la app construida, guarda trazas al fallar
e2e/flujos.md                         lista de flujos que cuestan dinero si fallan, con su razón
e2e/<flujo>.spec.ts                   un archivo por flujo de la lista
e2e/sesion.setup.ts                   inicia sesión una vez y guarda el estado de sesión
supabase/seed.sql                     usuarios y organizaciones de prueba (kit-datos)
package.json                          scripts: test, test:watch, test:e2e
```
En proyectos con módulos, las pruebas unitarias viven junto al código (`logica/*.test.ts`) y la
del contrato en la raíz del módulo.

### Fábrica de datos
```ts
// tests/fabricas/factura.ts
let n = 0
export function crearFactura(cambios: Partial<FacturaEntrada> = {}): FacturaEntrada {
  n += 1
  return {
    clienteId: crypto.randomUUID(),
    numero: `F-${Date.now()}-${n}`,        // único aunque las pruebas corran en paralelo
    total: 10_000,                         // dinero en la unidad mínima
    moneda: 'COP',
    ...cambios
  }
}
```

### Reloj inyectado
```ts
// logica/vencimiento.ts: recibe la fecha de hoy como parámetro
export const estaVencida = (f: Factura, hoy: Date) => f.vence < hoy
// la prueba pasa una fecha fija; no depende del día en que corre
```

## Pasos que agrega al plan
Cada paso va a `plan/tareas.json` con `kit: "masterplan:kit-pruebas"`.

**Configuración de pruebas** (ola del esqueleto, hito `esqueleto`)
- Archivos: `vitest.config.ts`, `tests/setup.ts`, `tests/fabricas/`, `package.json`
- CUANDO se corre `npm test` EL SISTEMA DEBE ejecutar al menos una prueba real y salir 0.
- CUANDO una prueba falla EL SISTEMA DEBE salir distinto de 0 y mostrar el nombre de la prueba.
- Verificar: `npm test`

**Pruebas en el orden de cada tarea** (regla para toda tarea de la fase 6)
- CUANDO una tarea tiene criterios EL SISTEMA DEBE tener una prueba por criterio, vista fallar antes de implementar.
- Verificar: salida roja guardada como evidencia y luego `npm test` en verde.

**Datos de prueba**
- Archivos: `tests/fabricas/`, `supabase/seed.sql`, `tests/ayudas/`
- CUANDO dos pruebas crean la misma entidad EL SISTEMA DEBE usar valores únicos sin chocar.
- CUANDO se corre `supabase db reset` EL SISTEMA DEBE cargar la semilla con 2 organizaciones y 3 usuarios.
- Verificar: `npx vitest run --sequence.shuffle`

**Contrato por borde**
- Archivos: `tests/contrato/<borde>.test.ts`
- CUANDO un borde recibe una entrada inválida EL SISTEMA DEBE responder el error común (código, mensaje, id de rastreo).
- CUANDO un borde recibe una petición sin permiso EL SISTEMA DEBE rechazarla.
- Verificar: `npx vitest run tests/contrato`

**e2e mínimo**
- Archivos: `playwright.config.ts`, `e2e/flujos.md`, `e2e/*.spec.ts`
- CUANDO una persona nueva entra y hace el flujo principal EL SISTEMA DEBE completarlo de punta a punta.
- CUANDO falla un e2e EL SISTEMA DEBE guardar traza y captura como artefacto.
- Verificar: `npm run test:e2e`

**Regresión** (cada vez que se corrige un bug)
- CUANDO se repite la situación del bug EL SISTEMA DEBE comportarse bien; la prueba nueva falla sin el arreglo.
- Verificar: correr la prueba antes y después del arreglo y guardar ambas salidas.

## Pruebas obligatorias
1. Una prueba real en el esqueleto (no un `expect(true)`): atraviesa pantalla o endpoint, lógica y datos.
2. Por borde: entrada válida, entrada inválida, sin sesión y sin permiso.
3. Por módulo: el `<modulo>.test.ts` del contrato.
4. Aislamiento entre clientes con usuarios reales (`masterplan:kit-datos`).
5. Orden aleatorio: toda la suite pasa con `--sequence.shuffle` dos veces seguidas.
6. Un e2e por cada flujo de `e2e/flujos.md`.
7. Un arranque sin una variable de entorno requerida falla diciendo cuál falta (B3).

## Lista de producción
- [ ] `npm test` sale 0 en una máquina limpia y en CI
- [ ] Cada flujo de `e2e/flujos.md` tiene su e2e en verde contra la versión construida
- [ ] El tiempo total de las pruebas cabe en el presupuesto de `arquitectura.md`
- [ ] No hay `.skip` ni `.only` sin una nota con fecha y dueño
- [ ] La semilla y las fábricas no contienen datos reales ni secretos
- [ ] Las credenciales de e2e son de usuarios de prueba y viven en la configuración de CI, no en el repo
- [ ] Un e2e de humo corre contra la vista previa antes de promover a producción (`masterplan:kit-deploy`)

## Trampas
- Una prueba que pasa porque simula tu propio código no comprueba nada: simula el borde y usa real lo tuyo.
- El orden fijo oculta dependencias entre pruebas. Corre con orden aleatorio desde la primera semana.
- Los selectores por clase CSS se rompen con cada cambio de estilo. Usa rol, etiqueta o texto accesible.
- Las esperas fijas (`waitForTimeout`) generan pruebas inestables. Espera una condición visible.
- Los reintentos automáticos sirven para diagnosticar, no para aprobar: una prueba que necesita
  reintento está inestable; arréglala o ponla en cuarentena con fecha.
- La cobertura mide líneas ejecutadas, no comportamiento comprobado. Úsala como pista sobre
  `logica/` y deja que los criterios del plan decidan qué probar.
- Probar RLS desde el panel de SQL salta las políticas; usa clientes autenticados reales.
- Un e2e por cada pantalla vuelve lenta la suite. Los flujos que cuestan dinero van a e2e; el resto, por debajo.
- Una fábrica con valores fijos (mismo correo, mismo id) choca cuando las pruebas corren en paralelo.
- Las respuestas grabadas de un tercero envejecen. Anota la fecha de la grabación y renuévala cuando cambie su contrato.
