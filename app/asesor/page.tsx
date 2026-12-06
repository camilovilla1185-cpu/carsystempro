import type { Metadata } from "next"
import { AccesoRestringido } from "@/components/acceso-restringido"
import { BandejaAsesor, type HiloAsesor } from "@/components/asesor/bandeja-asesor"
import { TablaTarifas } from "@/components/tabla-tarifas"
import { pisoMinimo, precioSugerido } from "@/lib/rules"
import { puede, requerirSesion } from "@/lib/sesion"
import { getReferencias, listarAuditoria, listarCotizaciones } from "@/lib/store"
import type { EventoAuditoria } from "@/lib/types"

export const metadata: Metadata = { title: "Bandeja del asesor · Carsystem" }
export const dynamic = "force-dynamic"

export default async function AsesorPage() {
  const sesion = await requerirSesion("/asesor")
  if (!puede(sesion.rol, "atenderHilos")) return <AccesoRestringido rolesPermitidos="asesor o gerencia" rolActual={sesion.rol} />

  const [cots, refs, auditoria] = await Promise.all([listarCotizaciones(), getReferencias(), listarAuditoria()])
  const porRef = new Map(refs.map((r) => [r.id, r]))
  const porHilo = new Map<string, EventoAuditoria[]>()
  for (const e of [...auditoria].reverse()) {
    if (e.entidad !== "cotizacion" || !e.entidad_id) continue
    porHilo.set(e.entidad_id, [...(porHilo.get(e.entidad_id) ?? []), e])
  }

  const ahora = Date.now()
  const hilos: HiloAsesor[] = cots.flatMap((cot) => {
    const ref = porRef.get(cot.referencia_id)
    if (!ref) return []
    const horasEspera = Math.max(0, (ahora - new Date(cot.creada_en).getTime()) / 3_600_000)
    return [{ cot, ref, piso: pisoMinimo(ref), sugerido: precioSugerido(ref, cot.tipo_cliente), eventos: porHilo.get(cot.id) ?? [], horasEspera }]
  })

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary md:text-4xl">Bandeja del asesor</h1>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          La IA solo redacta un BORRADOR_IA que el cliente no ve. Tú lo apruebas y envías, confirmas el precio (nunca bajo costo + margen mínimo) y cierras cada hilo con su motivo.
        </p>
      </header>
      <BandejaAsesor hilos={hilos} />
      <TablaTarifas referencias={refs} editable={puede(sesion.rol, "editarTarifas")} />
    </div>
  )
}
