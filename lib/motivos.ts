export const MOTIVOS = {
  ganada: ["Precio competitivo", "Entrega inmediata", "Rapidez de respuesta", "Asesoría técnica", "Cliente recurrente"],
  perdida: ["Precio alto", "Sin stock / tiempo de pedido", "Compró en otro almacén", "No respondió", "Referencia equivocada"],
} as const

export type ResultadoCierre = keyof typeof MOTIVOS

export function motivoValido(resultado: ResultadoCierre, motivo: string) {
  return (MOTIVOS[resultado] as readonly string[]).includes(motivo)
}

/** Los motivos se guardan como "Motivo · detalle"; el tablero agrupa por la parte fija. */
export function motivoBase(motivo: string | null) {
  return (motivo ?? "").split(" · ")[0].trim() || "Sin motivo"
}

export const STOCK_MINIMO = 2
export const HORAS_URGENTE = 2
