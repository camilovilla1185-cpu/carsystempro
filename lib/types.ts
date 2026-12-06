export const ROLES = ["cliente", "asesor", "gerencia"] as const
export type Rol = (typeof ROLES)[number]

export const CANALES = ["whatsapp", "instagram", "telefono", "mostrador"] as const
export type Canal = (typeof CANALES)[number]

export type TipoCliente = "taller" | "particular"
export type Estado = "pendiente" | "respondida" | "ganada" | "perdida"

export type Referencia = {
  id: string
  nombre: string
  categoria: string
  marca: string
  linea: string
  anio: number
  costo: number
  precio_lista: number
  existencias: number
  nota_asesoria?: string | null
}

/** Lo único que puede viajar al navegador del cliente: sin costo ni precio de lista. */
export type ReferenciaPublica = Omit<Referencia, "costo" | "precio_lista" | "nota_asesoria">

export type Cotizacion = {
  id: string
  referencia_id: string
  tipo_cliente: TipoCliente
  canal: Canal
  autorizacion_1581: boolean
  mensaje: string | null
  precio: number | null
  vigencia_hasta: string | null
  estado: Estado
  motivo: string | null
  borrador_ia: string | null
  usuario: string | null
  creada_en: string
  respondida_en: string | null
  cerrada_en: string | null
}

export type EventoAuditoria = {
  id: string
  entidad: "cotizacion" | "referencia"
  entidad_id: string
  accion: string
  usuario: Rol | "sistema" | "ia"
  detalle: string | null
  en: string
}

export type Resultado<T> = { ok: true; data: T } | { ok: false; error: string }
