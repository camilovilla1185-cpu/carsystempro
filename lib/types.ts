export const ROLES = ["cliente", "asesor", "gerencia"] as const
export type Rol = (typeof ROLES)[number]

export const CANALES = ["whatsapp", "instagram", "telefono", "mostrador"] as const
export type Canal = (typeof CANALES)[number]

export type TipoCliente = "taller" | "particular"
export type Estado = "pendiente" | "respondida" | "ganada" | "perdida"
export const URGENCIAS = ["alta", "media", "baja"] as const
export type Urgencia = (typeof URGENCIAS)[number]

export type Referencia = {
  id: string
  nombre: string
  categoria: string
  marca: string
  linea: string
  anio: number
  costo: number
  precio_lista: number
  margen_minimo_pct: number
  existencias: number
  nota_asesoria?: string | null
}

/** Lo único que puede viajar al navegador del cliente: sin costo, precio de lista ni margen. */
export type ReferenciaPublica = Pick<Referencia, "id" | "nombre" | "categoria" | "marca" | "linea" | "anio" | "existencias">

export type Mensaje = {
  id: string
  tipo: "respuesta" | "seguimiento" | "sistema"
  texto: string
  enviado_en: string
  por: string
  /** "ia_aprobada": borrador de IA que un humano aprobó explícitamente. */
  origen: "ia_aprobada" | "manual" | "sistema"
}

export const MAX_SEGUIMIENTOS = 2

export type Cotizacion = {
  id: string
  referencia_id: string
  cliente_nombre: string
  cliente_correo: string
  cantidad: number
  tipo_cliente: TipoCliente
  canal: Canal
  autorizacion_1581: boolean
  autoriza_seguimiento: boolean
  baja: boolean
  mensaje: string | null
  precio: number | null
  vigencia_hasta: string | null
  estado: Estado
  motivo: string | null
  /** Texto generado por IA. Nunca llega al cliente mientras borrador_estado sea BORRADOR_IA. */
  borrador_ia: string | null
  borrador_estado: "BORRADOR_IA" | null
  /** Clasificación automática al llegar la solicitud (IA o regla de respaldo). */
  urgencia: Urgencia | null
  mensajes: Mensaje[]
  usuario: string | null
  creada_en: string
  respondida_en: string | null
  cerrada_en: string | null
}

export type ActorAuditoria = Rol | "sistema" | "ia" | "anonimo"

export type EventoAuditoria = {
  id: string
  fecha_hora: string
  usuario_correo: string
  rol: ActorAuditoria
  entidad: "cotizacion" | "referencia" | "sesion" | "datos" | "empresa"
  entidad_id: string | null
  accion: string
  valor_anterior: string | null
  valor_nuevo: string | null
}

export type Empresa = {
  nombre: string
  logo: { tipo: string; base64: string; actualizado_en: string } | null
}

/** operador: persona real que pasó el doble factor; correo puede ser una vista de rol ("Ver como"). */
export type Sesion = { correo: string; nombre: string; rol: Rol; operador: string }

export type Resultado<T> = { ok: true; data: T } | { ok: false; error: string; campos?: Record<string, string> }
