import "server-only"

type EventoMake = {
  evento: "cotizacion_creada" | "cotizacion_cerrada" | "stock_bajo"
  cotizacion_id?: string
  referencia_id: string
  estado?: string
  motivo?: string
  precio?: number | null
  existencias?: number
}

/**
 * Envía el evento a un escenario de Make si MAKE_WEBHOOK_URL está configurada.
 * No incluye nombre, correo ni costo del cliente. Si Make falla, la operación principal no se interrumpe.
 */
export async function notificarMake(evento: EventoMake) {
  const url = process.env.MAKE_WEBHOOK_URL
  if (!url || !url.startsWith("https://")) return false
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...evento, enviado_en: new Date().toISOString() }),
      signal: AbortSignal.timeout(3000),
    })
    return res.ok
  } catch {
    return false
  }
}

export function makeConfigurado() {
  return Boolean(process.env.MAKE_WEBHOOK_URL?.startsWith("https://"))
}
