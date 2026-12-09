// Contrato de estado del mod de Masterplan (valores que dibujan el panel y la banda).

export type MasterplanSesion = {
  id: string
  fase: number
  ola?: number
  nombre?: string
  visto: number
}

export type MasterplanMensaje = {
  id: string
  de: string
  deFase?: number
  para: string
  texto: string
  fecha: number
  leidoPor: string[]
}

export type MasterplanAvance = {
  nombre: string
  hechas: number
  total: number
}

export type MasterplanResumen = {
  proyecto: string
  raiz: string
  fase: number
  faseNombre: string
  tareasHechas: number
  tareasTotal: number
  siguiente?: string
  // Los campos siguientes pueden faltar en un estado guardado por una versión anterior del mod.
  modulos?: MasterplanAvance[]
  olas?: MasterplanAvance[]
  bloqueadas?: number
  planRuta?: string
  sesiones: MasterplanSesion[]
  sinLeer: number
}

declare module 'claude-code' {
  interface PluginState {
    masterplan: {
      resumen: MasterplanResumen | null
      bandaOculta: boolean
    }
  }
}
