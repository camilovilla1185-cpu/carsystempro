import { NextResponse } from "next/server"
import { reporte } from "@/lib/reporte"

// GET /api/reporte → mismos indicadores del tablero, para Power BI (Obtener datos → Web).
// Solo agregados: no expone costos ni datos personales.
export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json(await reporte(), { headers: { "Cache-Control": "no-store" } })
}
