import { CANALES, type Canal, type TipoCliente } from "./types"

// Se usa igual en el navegador (feedback inmediato) y en el servidor (la validación que cuenta).

export const PATRON_CORREO = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i
export const CANTIDAD_MAX = 20

export type SolicitudCotizacion = {
  referenciaId: string
  nombre: string
  correo: string
  cantidad: number
  tipoCliente: TipoCliente
  canal: Canal
  autorizacion1581: boolean
  autorizaSeguimiento: boolean
  mensaje?: string
}

export function validarSolicitud(s: SolicitudCotizacion, idsValidos?: string[]): Record<string, string> {
  const errores: Record<string, string> = {}
  if (!s.referenciaId || (idsValidos && !idsValidos.includes(s.referenciaId))) errores.referencia = "Elige una referencia válida del catálogo."
  const nombre = s.nombre?.trim() ?? ""
  if (nombre.length < 2) errores.nombre = "Escribe tu nombre."
  else if (nombre.length > 80) errores.nombre = "Máximo 80 caracteres."
  const correo = s.correo?.trim() ?? ""
  if (!correo) errores.correo = "El correo es obligatorio."
  else if (correo.length > 120 || !PATRON_CORREO.test(correo)) errores.correo = "Escribe un correo válido (ej.: nombre@dominio.com)."
  if (!Number.isInteger(s.cantidad) || s.cantidad < 1 || s.cantidad > CANTIDAD_MAX) errores.cantidad = `La cantidad debe ser un entero entre 1 y ${CANTIDAD_MAX}.`
  if (s.tipoCliente !== "taller" && s.tipoCliente !== "particular") errores.tipo = "Elige un tipo de cliente."
  if (!CANALES.includes(s.canal)) errores.canal = "Elige un canal válido."
  if (s.autorizacion1581 !== true) errores.ley1581 = "Debes autorizar el tratamiento de datos (Ley 1581 de 2012) para cotizar."
  if (typeof s.autorizaSeguimiento !== "boolean") errores.seguimiento = "Valor inválido."
  if ((s.mensaje ?? "").length > 500) errores.mensaje = "Máximo 500 caracteres."
  return errores
}
