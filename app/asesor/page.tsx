import type { Metadata } from "next"
import { AccesoRestringido } from "@/components/acceso-restringido"
import { BandejaAsesor, type HiloAsesor } from "@/components/asesor/bandeja-asesor"
import { getRol, puedeFijarPrecio } from "@/lib/rol"
import { pisoMinimo, precioSugerido } from "@/lib/rules"
import { getReferencias, listarAuditoria, listarCotizaciones } from "@/lib/store"
import type { EventoAuditoria } from "@/lib/types"

export const metadata: Metadata = { title: "Bandeja del asesor · Carsystem" }
export const dynamic = "force-dynamic"

export default async function AsesorPage() {
  const rol = await getRol()
  if (!puedeFijarPrecio(rol)) return <AccesoRestringido rolesPermitidos="asesor o gerencia" />

  const [cots, refs, auditoria] = await Promise.all([listarCotizaciones(), getReferencias(), listarAuditoria()])
  const porRef = new Map(refs.map((r) => [r.id, r]))
  const porHilo = new Map<string, EventoAuditoria[]>()
  for (const e of auditoria) {
    if (e.entidad !== "cotizacion") continue
    porHilo.set(e.entidad_id, [...(porHilo.get(e.entidad_id) ?? []), e])
  }

  const hilos: HiloAsesor[] = cots.flatMap((cot) => {
    const ref = porRef.get(cot.referencia_id)
    if (!ref) return []
    return [{
      cot,
      ref,
      piso: pisoMinimo(ref),
      sugerido: precioSugerido(ref, cot.tipo_cliente),
      eventos: porHilo.get(cot.id) ?? [],
    }]
  })

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary md:text-4xl">Bandeja del asesor</h1>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          La IA solo redacta. Tú confirmas el precio (nunca por debajo de costo + margen mínimo) y cierras cada hilo con su motivo.
        </p>
      </header>
      <BandejaAsesor hilos={hilos} />
    </div>
  )
}
