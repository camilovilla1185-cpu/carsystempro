import { Siren } from "lucide-react"
import type { Reporte } from "@/lib/reporte"

type Props = { urgencia: Reporte["actual"]["urgenciaAbiertas"]; medianaAltaHoras: number | null }

const NIVELES = [
  { clave: "alta", label: "Alta", barra: "bg-destructive", texto: "text-destructive" },
  { clave: "media", label: "Media", barra: "bg-accent", texto: "text-accent" },
  { clave: "baja", label: "Baja", barra: "bg-muted-foreground", texto: "text-muted-foreground" },
  { clave: "sinClasificar", label: "Sin clasificar", barra: "bg-border", texto: "text-muted-foreground" },
] as const

export function PanelUrgencia({ urgencia, medianaAltaHoras }: Props) {
  const total = NIVELES.reduce((s, n) => s + urgencia[n.clave], 0)

  return (
    <section aria-labelledby="titulo-urgencia" className="flex flex-col gap-4 rounded-2xl bg-card p-5 ring-1 ring-border">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-urgencia" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Siren className="size-4 text-destructive" aria-hidden="true" />
            Urgencia de solicitudes abiertas
          </h2>
          <p className="text-xs text-muted-foreground">
            {total} abiertas (pendientes o con precio sin cerrar)
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Mediana de respuesta en prioridad alta:{" "}
          <span className="font-semibold text-foreground">{medianaAltaHoras === null ? "sin datos" : `${medianaAltaHoras} h`}</span>
        </p>
      </div>

      {total === 0 ? (
        <p className="text-sm text-muted-foreground">No hay solicitudes abiertas.</p>
      ) : (
        <>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {NIVELES.map((n) =>
              urgencia[n.clave] > 0 ? (
                <div key={n.clave} className={n.barra} style={{ width: `${(urgencia[n.clave] / total) * 100}%` }} />
              ) : null,
            )}
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {NIVELES.map((n) => (
              <div key={n.clave} className="flex flex-col gap-1">
                <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className={`size-2 rounded-full ${n.barra}`} aria-hidden="true" />
                  {n.label}
                </dt>
                <dd className={`font-heading text-2xl font-bold ${n.texto}`}>{urgencia[n.clave]}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  )
}
