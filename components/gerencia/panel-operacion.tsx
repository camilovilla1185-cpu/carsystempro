import { AlertTriangle } from "lucide-react"
import { motivoBase, STOCK_MINIMO } from "@/lib/motivos"
import type { Cotizacion, Referencia } from "@/lib/types"

type Props = { cotizaciones: Cotizacion[]; referencias: Referencia[]; makeActivo: boolean }

function conteo(cots: Cotizacion[]) {
  const mapa = new Map<string, number>()
  for (const c of cots) mapa.set(motivoBase(c.motivo), (mapa.get(motivoBase(c.motivo)) ?? 0) + 1)
  return [...mapa.entries()].sort((a, b) => b[1] - a[1])
}

function Barras({ titulo, filas, clase }: { titulo: string; filas: [string, number][]; clase: string }) {
  const max = Math.max(1, ...filas.map(([, n]) => n))
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-foreground">{titulo}</h3>
      {filas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin cierres todavía.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {filas.map(([motivo, n]) => (
            <li key={motivo} className="flex flex-col gap-1">
              <div className="flex justify-between gap-2 text-sm">
                <span className="truncate">{motivo}</span>
                <span className="font-semibold tabular-nums">{n}</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted">
                <div className={`h-1.5 rounded-full ${clase}`} style={{ width: `${(n / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function PanelOperacion({ cotizaciones, referencias, makeActivo }: Props) {
  const ganadas = conteo(cotizaciones.filter((c) => c.estado === "ganada"))
  const perdidas = conteo(cotizaciones.filter((c) => c.estado === "perdida"))
  const stockBajo = referencias.filter((r) => r.existencias > 0 && r.existencias <= STOCK_MINIMO)

  return (
    <section aria-labelledby="titulo-operacion" className="grid gap-4 lg:grid-cols-3">
      <h2 id="titulo-operacion" className="sr-only">Motivos de cierre y stock</h2>
      <div className="flex flex-col gap-6 rounded-2xl bg-card p-5 ring-1 ring-border lg:col-span-2 sm:flex-row">
        <div className="flex-1"><Barras titulo="Por qué ganamos" filas={ganadas} clase="bg-success" /></div>
        <div className="flex-1"><Barras titulo="Por qué perdimos" filas={perdidas} clase="bg-destructive" /></div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-card p-5 ring-1 ring-border">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <AlertTriangle className="size-4 text-accent" aria-hidden="true" />
          Stock bajo (≤ {STOCK_MINIMO} unidades)
        </h3>
        {stockBajo.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ninguna referencia en alerta.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {stockBajo.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 truncate">{r.nombre}</span>
                <span className="shrink-0 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-accent">{r.existencias} u.</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-auto text-xs leading-relaxed text-muted-foreground">
          {makeActivo
            ? "Make activo: cada cotización, cierre y alerta de stock se envía al escenario configurado."
            : "Make no configurado: agrega MAKE_WEBHOOK_URL en Vars para enviar cotizaciones, cierres y alertas."}
        </p>
      </div>
    </section>
  )
}
