const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 })
const fecha = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" })
const hora = new Intl.DateTimeFormat("es-CO", { timeStyle: "short", timeZone: "America/Bogota" })

export const formatoPesos = (v: number) => pesos.format(v)
export const formatoFecha = (iso: string) => fecha.format(new Date(iso))
export const formatoHora = (iso: string) => hora.format(new Date(iso))

export function formatoDuracion(desde: string, hasta: string) {
  const min = Math.max(0, Math.round((Date.parse(hasta) - Date.parse(desde)) / 60_000))
  if (min < 1) return "al instante"
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export const etiquetaCanal: Record<string, string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  telefono: "Teléfono",
  mostrador: "Mostrador",
}

export const etiquetaCategoria: Record<string, string> = {
  frenos: "Frenos",
  motor: "Motor",
  suspension: "Suspensión",
  electricos: "Eléctricos",
  refrigeracion: "Refrigeración",
  filtros: "Filtros",
}
