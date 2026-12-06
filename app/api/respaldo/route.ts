import { getSesion, puede } from "@/lib/sesion"
import { exportarDatos, registrar } from "@/lib/store"

export const dynamic = "force-dynamic"

/** Respaldo descargable (control 7). Solo gerencia: contiene costos y datos de clientes. */
export async function GET() {
  const sesion = await getSesion()
  if (!sesion || !puede(sesion.rol, "administrar")) return Response.json({ error: "No autorizado" }, { status: 403 })

  const datos = await exportarDatos()
  const generado = new Date().toISOString()
  await registrar({ usuario_correo: sesion.correo, rol: sesion.rol, entidad: "datos", entidad_id: null, accion: "respaldo descargado", valor_anterior: null, valor_nuevo: `${datos.cotizaciones.length} cotizaciones` })

  return new Response(JSON.stringify({ version: 1, generado, datos }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="carsystem-respaldo-${generado.slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  })
}
