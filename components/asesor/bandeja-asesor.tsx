"use client"

import { useState } from "react"
import type { Cotizacion, EventoAuditoria, Referencia } from "@/lib/types"
import { cn } from "@/lib/utils"
import { HiloCard } from "./hilo-card"

export type HiloAsesor = {
  cot: Cotizacion
  ref: Referencia
  piso: number
  sugerido: number
  eventos: EventoAuditoria[]
  horasEspera: number
}

const PESO_URGENCIA: Record<string, number> = { alta: 0, media: 1, sin: 2, baja: 3 }

const VISTAS = [
  { id: "pendiente", label: "Sin precio", filtro: (c: Cotizacion) => c.estado === "pendiente" },
  { id: "respondida", label: "Por cerrar", filtro: (c: Cotizacion) => c.estado === "respondida" },
  { id: "cerrada", label: "Cerradas", filtro: (c: Cotizacion) => c.estado === "ganada" || c.estado === "perdida" },
] as const

export function BandejaAsesor({ hilos }: { hilos: HiloAsesor[] }) {
  const [vista, setVista] = useState<(typeof VISTAS)[number]["id"]>("pendiente")
  const actual = VISTAS.find((v) => v.id === vista)!
  const visibles = hilos
    .filter((h) => actual.filtro(h.cot))
    .sort((a, b) => {
      if (vista === "cerrada") return a.horasEspera - b.horasEspera
      const porUrgencia = PESO_URGENCIA[a.cot.urgencia ?? "sin"] - PESO_URGENCIA[b.cot.urgencia ?? "sin"]
      return porUrgencia || b.horasEspera - a.horasEspera
    })

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Estado de los hilos" className="flex w-fit gap-1 rounded-xl bg-secondary p-1">
        {VISTAS.map((v) => {
          const n = hilos.filter((h) => v.filtro(h.cot)).length
          return (
            <button
              key={v.id}
              role="tab"
              id={`tab-${v.id}`}
              aria-selected={vista === v.id}
              aria-controls="panel-hilos"
              onClick={() => setVista(v.id)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                vista === v.id ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-primary",
              )}
            >
              {v.label}
              <span className={cn("rounded-full px-1.5 text-xs", vista === v.id && v.id === "pendiente" && n > 0 ? "bg-accent text-accent-foreground" : "bg-muted")}>
                {n}
              </span>
            </button>
          )
        })}
      </div>

      <div id="panel-hilos" role="tabpanel" aria-labelledby={`tab-${vista}`} className="grid gap-4 md:grid-cols-2">
        {visibles.map((h) => <HiloCard key={h.cot.id} hilo={h} />)}
        {visibles.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-sm text-muted-foreground ring-1 ring-border md:col-span-2">No hay hilos en esta vista.</p>
        )}
      </div>
    </div>
  )
}
