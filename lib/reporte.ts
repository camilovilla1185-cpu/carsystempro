import "server-only"
import { lineaBase, metas } from "./seed"
import { getReferencias, listarCotizaciones } from "./store"

function mediana(valores: number[]) {
  if (!valores.length) return null
  const s = [...valores].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  const v = s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
  return Math.round(v * 100) / 100
}

/** Indicadores para el tablero de gerencia y para Power BI (GET /api/reporte). */
export async function reporte() {
  const [cots, refs] = await Promise.all([listarCotizaciones(), getReferencias()])
  const conStock = new Set(refs.filter((r) => r.existencias > 0).map((r) => r.id))

  const respondidas = cots.filter((c) => c.respondida_en)
  const horas = (c: (typeof cots)[number]) => (Date.parse(c.respondida_en!) - Date.parse(c.creada_en)) / 3600_000
  // Las respuestas instantáneas (con stock) bajan mucho la mediana global; por eso se reporta también la rama del asesor.
  const delAsesor = respondidas.filter((c) => horas(c) > 0.01)

  const ganadas = cots.filter((c) => c.estado === "ganada").length
  const perdidas = cots.filter((c) => c.estado === "perdida").length
  const cerradas = ganadas + perdidas
  const abiertas = cots.filter((c) => c.estado === "pendiente" || c.estado === "respondida")

  return {
    generadoEn: new Date().toISOString(),
    lineaBase,
    metas,
    actual: {
      medianaRespuestaHoras: mediana(respondidas.map(horas)),
      medianaRespuestaAsesorHoras: mediana(delAsesor.map(horas)),
      tasaCierrePct: cerradas ? Math.round((ganadas / cerradas) * 1000) / 10 : null,
      totales: {
        creadas: cots.length,
        respondidas: respondidas.length,
        pendientes: cots.filter((c) => c.estado === "pendiente").length,
        ganadas,
        perdidas,
      },
      referenciasConStock: conStock.size,
      urgenciaAbiertas: {
        alta: abiertas.filter((c) => c.urgencia === "alta").length,
        media: abiertas.filter((c) => c.urgencia === "media").length,
        baja: abiertas.filter((c) => c.urgencia === "baja").length,
        sinClasificar: abiertas.filter((c) => !c.urgencia).length,
      },
      medianaRespuestaAltaHoras: mediana(respondidas.filter((c) => c.urgencia === "alta").map(horas)),
    },
  }
}

export type Reporte = Awaited<ReturnType<typeof reporte>>
