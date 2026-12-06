import { NextResponse } from "next/server"
import { listarCotizaciones } from "@/lib/store"

// GET /api/reporte/filas → una fila por cotización para Power BI (Obtener datos → Web).
// Sin nombre, correo, costo ni margen: solo lo necesario para los indicadores.
export const dynamic = "force-dynamic"

export async function GET() {
  const filas = (await listarCotizaciones()).map((c) => ({
    id: c.id.slice(0, 8),
    fecha: c.creada_en.slice(0, 10),
    referencia_id: c.referencia_id,
    cantidad: c.cantidad,
    tipo_cliente: c.tipo_cliente,
    canal: c.canal,
    horas_respuesta: c.respondida_en ? Math.round(((Date.parse(c.respondida_en) - Date.parse(c.creada_en)) / 3_600_000) * 100) / 100 : null,
    estado: c.estado,
    motivo_cierre: c.estado === "ganada" || c.estado === "perdida" ? c.motivo : null,
    valor_cop: c.estado === "ganada" ? c.precio : null,
  }))
  return NextResponse.json(filas, { headers: { "Cache-Control": "no-store" } })
}
