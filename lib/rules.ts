import "server-only"
import { config } from "./seed"
import type { Referencia, TipoCliente } from "./types"

// Reglas de negocio de Carsystem. Viven en el SERVIDOR; la IA nunca entra aquí.

/** Precio más bajo permitido: costo + margen mínimo de la referencia. */
export function pisoMinimo(ref: Referencia) {
  return Math.ceil(ref.costo * (1 + ref.margen_minimo_pct / 100))
}

/** Precio sugerido por tipo de cliente (el taller tiene descuento), nunca bajo el piso. */
export function precioSugerido(ref: Referencia, tipo: TipoCliente) {
  const base = tipo === "taller" ? Math.round(ref.precio_lista * (1 - config.descuentoTallerPct / 100)) : ref.precio_lista
  return Math.max(base, pisoMinimo(ref))
}

export function vigenciaDesde(fecha = new Date()) {
  return new Date(fecha.getTime() + config.vigenciaHoras * 3600_000).toISOString()
}
