# Kit · módulos · construcción

Segunda mitad del kit `masterplan:kit-modulos`. Las decisiones y los candados están en `SKILL.md`.

## Archivos que produce
```
masterplan/arquitectura.md            sección "Módulos": módulo | qué hace | contrato | depende de | tablas propias
src/modules/<modulo>/index.ts         contrato público, con el encabezado que lo describe
src/modules/<modulo>/ui/              (o rutas/ en Node y Cloudflare)
src/modules/<modulo>/logica/
src/modules/<modulo>/datos/
src/modules/<modulo>/<modulo>.test.ts
src/shared/                           env.ts, errores.ts, cliente de la base (un solo archivo), componentes y utilidades neutras
src/app/                              rutas y composición de módulos
eslint.config.js                      bloques de límites (referencia: skills/kit-modulos/ejemplo-limites.eslint.mjs)
tsconfig.json, vite.config.ts, vitest.config.ts   alias `@` → `src` en los tres
package.json                          script `mp:modulos` (ejecuta el subcomando `modulo revisar` del CLI en masterplan/bin/)
```

### Encabezado del contrato (`index.ts`)
```ts
/**
 * Módulo: facturacion
 * Qué hace: emite y consulta facturas de una organización.
 * Contrato público (lo único que otros módulos pueden usar):
 *   crearFactura(entrada)  → Respuesta<Factura>
 *   listarFacturas(filtro) → Respuesta<Factura[]>
 *   PanelFacturas          → componente de pantalla
 * Depende de: clientes
 * Tablas propias: facturas, lineas_factura
 */
export { crearFactura, listarFacturas } from './logica/facturas'
export { FacturaEntradaSchema } from './logica/esquemas'
export type { Factura, FacturaEntrada } from './logica/tipos'
export { PanelFacturas } from './ui/PanelFacturas'
```

### Prueba del contrato (`<modulo>.test.ts`)
```ts
import { describe, expect, it } from 'vitest'
import { crearFactura, FacturaEntradaSchema } from './index' // solo desde la puerta

describe('facturacion: contrato público', () => {
  it('rechaza una entrada sin cliente', () => {
    expect(FacturaEntradaSchema.safeParse({ lineas: [] }).success).toBe(false)
  })
  it('crea una factura con la entrada válida', async () => {
    const r = await crearFactura(/* entrada de la fábrica de pruebas */)
    expect(r.ok).toBe(true)
  })
})
```

## Pasos que agrega al plan
Cada paso va a `plan/tareas.json`. Las tareas de un módulo llevan `"modulo": "<modulo>"`.

**Base de módulos** (dentro de la ola del esqueleto, `kit: "masterplan:kit-modulos"`)
- Archivos: `src/shared/`, `src/app/`, `eslint.config.js`, alias en los tres archivos de configuración, `package.json`
- CUANDO un archivo importa una carpeta interna de otro módulo EL SISTEMA DEBE fallar el lint y el script `mp:modulos`, nombrando el archivo y el módulo.
- CUANDO un archivo de `src/shared/` importa de un módulo EL SISTEMA DEBE fallar el lint.
- CUANDO un archivo de `ui/` importa de `datos/` EL SISTEMA DEBE fallar el lint.
- Verificar: `npm run lint && npm run mp:modulos`

**Un módulo** (una tarea por módulo, `"modulo": "<modulo>"`)
- Archivos: `src/modules/<modulo>/**`
- CUANDO se crea el módulo con `modulo nuevo <nombre>` EL SISTEMA DEBE dejar `index.ts`, las carpetas internas y un `<modulo>.test.ts` que pasa.
- CUANDO otro módulo usa una función pública EL SISTEMA DEBE importarla de `@/modules/<modulo>`.
- CUANDO se llama una función pública con una entrada inválida EL SISTEMA DEBE devolver el error con forma común (B4, B5).
- Verificar: `npx vitest run src/modules/<modulo> && npm run mp:modulos`

**Composición en pantallas o rutas** (tarea sin `modulo`, en `src/app/`)
- CUANDO una pantalla usa dos módulos EL SISTEMA DEBE importar solo sus contratos.
- Verificar: `npm run lint && npm test`

**Tabla de módulos al día** (en cada tarea que cambie un contrato)
- CUANDO cambia el `index.ts` de un módulo EL SISTEMA DEBE reflejarlo en el encabezado del contrato y en la sección "Módulos" de `arquitectura.md`.
- Verificar: revisión de `masterplan:revisor-codigo` contra el diff.

## Pruebas obligatorias
1. Contrato por módulo: cada función pública con entrada válida, entrada inválida y el caso de error del negocio.
2. Límite roto a propósito: un archivo temporal que importa `@/modules/<a>/logica/<x>` desde otro módulo hace fallar `lint` y `mp:modulos`; se borra el archivo y quedan en verde. Se hace una vez en la tarea de la base y se guarda la salida en `masterplan/evidencia/`.
3. Ciclos: la herramienta de ciclos sale 0 sobre `src/`.
4. `src/shared/` sin módulos: la regla de lint falla si se agrega un import de módulo.
5. Módulo reemplazable: la prueba de un módulo que depende de otro usa un doble que cumple el tipo del contrato; si el contrato cambia, el doble deja de compilar.

## Lista de producción
- [ ] La tabla "Módulos" de `arquitectura.md` coincide con las carpetas de `src/modules/` y con los `index.ts`
- [ ] `mp:modulos` y el lint de límites están en `plan/gate.md` y en el workflow de CI
- [ ] Ningún módulo importa de otro por ruta interna ni por ruta relativa
- [ ] Cada módulo tiene su prueba de contrato en verde
- [ ] Cada tabla de la base tiene un módulo dueño anotado en `datos.md`
- [ ] No quedan carpetas `legacy/` ni `utils/` con lógica de negocio sin dueño

## Trampas
- Los atajos con `export *` en `index.ts` vuelven público todo lo interno. Exporta nombre por nombre.
- Un `index.ts` que crece sin freno señala un módulo que mezcla dos conceptos: divídelo cuando pase de ~10 exportaciones.
- La regla de lint solo ve rutas con `modules/` en el texto. Dentro de un módulo, importa los
  módulos vecinos siempre por `@/modules/<otro>`; así lint y `modulo revisar` coinciden.
- Los tipos de otro módulo también son contrato. Exporta el tipo desde el `index.ts` y úsalo desde ahí,
  en lugar de copiar su forma o de importarlo de `logica/tipos`.
- `shared/` es para lo neutro. Cuando una utilidad menciona "factura" o "cliente", pertenece a un módulo.
- Las tablas compartidas entre módulos rompen los límites por la puerta de atrás. Asigna un dueño
  a cada tabla y expón las lecturas de los demás como funciones del contrato.
- En Next.js, un componente de cliente que importa `index.server.ts` rompe el build. Los componentes
  de cliente importan `index.ts`; las páginas de servidor pueden importar ambos.
- Mover un proyecto existente a módulos de una sola vez frena todo. Mueve un módulo por cambio,
  con sus pruebas en verde antes de pasar al siguiente.
