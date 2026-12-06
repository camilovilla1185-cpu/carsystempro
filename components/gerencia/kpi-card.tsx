import { cn } from "@/lib/utils"

type Props = {
  titulo: string
  unidad: string
  actual: number | null
  base: number
  meta: number
  menorEsMejor?: boolean
  nota?: string
}

/** Muestra dónde está el indicador en el recorrido línea base → meta. */
export function KpiCard({ titulo, unidad, actual, base, meta, menorEsMejor = false, nota }: Props) {
  const progreso = actual === null ? 0 : Math.min(1, Math.max(0, (actual - base) / (meta - base)))
  const cumple = actual !== null && (menorEsMejor ? actual <= meta : actual >= meta)
  const mejora = actual !== null && (menorEsMejor ? actual < base : actual > base)

  return (
    <article className="flex flex-col gap-5 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{titulo}</h2>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-semibold",
            cumple ? "bg-success-soft text-success" : mejora ? "bg-secondary text-primary" : "bg-warning-soft text-accent",
          )}
        >
          {actual === null ? "Sin datos" : cumple ? "Meta cumplida" : mejora ? "Mejorando" : "Bajo la línea base"}
        </span>
      </div>

      <p className="font-heading text-5xl font-extrabold tracking-tight text-primary">
        {actual ?? "—"}
        <span className="ml-1 text-2xl font-bold text-muted-foreground">{unidad}</span>
      </p>

      <div className="flex flex-col gap-2">
        <div
          role="meter"
          aria-label={`Avance de ${titulo} hacia la meta`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progreso * 100)}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className={cn("h-full rounded-full", cumple ? "bg-success" : "bg-accent")} style={{ width: `${progreso * 100}%` }} />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Base {base} {unidad}</span>
          <span>Meta {meta} {unidad}</span>
        </div>
      </div>

      {nota && <p className="text-xs leading-relaxed text-muted-foreground">{nota}</p>}
    </article>
  )
}
