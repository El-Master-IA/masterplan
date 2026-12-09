// Referencia de masterplan:kit-modulos. Bloques de límites de importación para eslint.config.js
// (configuración plana). Cópialos dentro de la configuración que ya tenga el proyecto y ajusta los
// nombres de carpeta si tu repo difiere. No trae plugins: usa solo la regla no-restricted-imports.
//
// Importante: en configuración plana, cada bloque que define no-restricted-imports reemplaza al
// anterior para los archivos que cubre. Por eso cada bloque repite los patrones entre módulos.

// Solo Next.js: la puerta hermana del servidor (`index.server.ts`) también es contrato.
// En los demás perfiles deja la lista vacía.
const excepcionServidor = [] // Next.js: ['!@/modules/*/index.server', '!**/modules/*/index.server']

// Entre módulos: solo se importa el contrato, `@/modules/<modulo>`.
const entreModulos = [
  {
    group: ['@/modules/*/*', ...excepcionServidor],
    message: 'Importa del contrato del módulo: "@/modules/<modulo>". Sus carpetas internas son privadas.'
  },
  {
    group: ['**/modules/*/*', ...excepcionServidor],
    message: 'Ruta hacia dentro de un módulo: usa "@/modules/<modulo>".'
  }
]

// B2: el SDK de la base solo entra por src/shared (donde se crea el cliente) y por datos/.
// En Node o Cloudflare agrega aquí el driver de la base (pg, drizzle-orm, bindings) con el mismo mensaje.
const sdkDeLaBase = [
  { group: ['@supabase/*'], message: 'El SDK de la base se importa solo en src/shared/ y en modules/*/datos/.' }
]

const limite = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] })

export default [
  // 1. Regla base para todo el código fuente: contratos entre módulos y SDK de la base fuera.
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: limite([...entreModulos, ...sdkDeLaBase])
  },

  // 2. Dentro de un módulo: la capa datos/ sí puede usar el SDK; ui/ y logica/ no.
  {
    files: ['src/modules/*/datos/**/*.{ts,tsx}'],
    rules: limite([
      ...entreModulos,
      { group: ['**/ui/**', '**/logica/**'], message: 'datos/ no importa de ui/ ni de logica/ (dirección ui → logica → datos).' }
    ])
  },
  {
    files: ['src/modules/*/logica/**/*.{ts,tsx}'],
    rules: limite([
      ...entreModulos,
      ...sdkDeLaBase,
      { group: ['**/ui/**'], message: 'logica/ no importa de ui/ (dirección ui → logica → datos).' }
    ])
  },
  {
    files: ['src/modules/*/ui/**/*.{ts,tsx}'],
    rules: limite([
      ...entreModulos,
      ...sdkDeLaBase,
      { group: ['**/datos/**'], message: 'ui/ pide los datos a logica/, no a datos/ (dirección ui → logica → datos).' }
    ])
  },

  // 3. Lo compartido no conoce a ningún módulo.
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    ignores: ['src/shared/supabase.ts'], // el único archivo que crea el cliente de la base
    rules: limite([
      ...sdkDeLaBase,
      { group: ['@/modules/*', '**/modules/**'], message: 'src/shared/ no importa de ningún módulo.' }
    ])
  },
  {
    files: ['src/shared/supabase.ts'],
    rules: limite([{ group: ['@/modules/*', '**/modules/**'], message: 'src/shared/ no importa de ningún módulo.' }])
  },

  // 4. Las pruebas del módulo importan su propio index; los límites entre módulos siguen valiendo.
  {
    files: ['src/modules/*/*.test.ts'],
    rules: limite(entreModulos)
  }
]
