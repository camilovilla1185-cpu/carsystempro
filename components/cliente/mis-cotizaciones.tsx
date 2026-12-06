import Link from "next/link"
import { formatoFecha, formatoPesos } from "@/lib/format"
import type { Estado, Mensaje } from "@/lib/types"
import { cn } from "@/lib/utils"

export type CotizacionVisible = {
  id: string
  referencia: string
  cantidad: number
  estado: Estado
  creada_en: string
  precio: number | null
  vigencia_hasta: string | null
  mensajes: Mensaje[]
  baja: boolean
  autoriza_seguimiento: boolean
  enlaceBaja: string
}

const ETIQUETA: Record<Estado, string> = {
  pendiente: "Esperando asesor",
  respondida: "Con precio",
  ganada: "Compra cerrada",
  perdida: "Cerrada",
}

export function MisCotizaciones({ cotizaciones, correo }: { cotizaciones: CotizacionVisible[]; correo: string }) {
  return (
    <section aria-labelledby="titulo-mis" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="titulo-mis" className="text-xl font-bold text-primary">Mis cotizaciones</h2>
        <p className="text-sm text-muted-foreground">Hilos asociados a {correo}. Solo ves mensajes que un asesor envió.</p>
      </div>
      {cotizaciones.length === 0 ? (
        <p className="rounded-xl bg-card p-5 text-sm text-muted-foreground ring-1 ring-border">Aún no tienes cotizaciones.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {cotizaciones.map((c) => {
            const enviados = c.mensajes.filter((m) => m.tipo !== "sistema" || c.estado !== "pendiente")
            return (
              <li key={c.id} className="flex flex-col gap-3 rounded-2xl bg-card p-5 ring-1 ring-border">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="font-semibold text-primary">{c.referencia}</span>
                    <span className="text-xs text-muted-foreground">x{c.cantidad} · {formatoFecha(c.creada_en)} · #{c.id.slice(0, 8)}</span>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", c.estado === "pendiente" ? "bg-warning-soft text-accent" : "bg-secondary text-primary")}>
                    {ETIQUETA[c.estado]}
                  </span>
                </div>
                {c.precio && (
                  <p className="text-sm">
                    <b className="font-heading text-lg text-primary">{formatoPesos(c.precio)}</b> c/u
                    {c.vigencia_hasta && <span className="text-muted-foreground"> · válido hasta {formatoFecha(c.vigencia_hasta)}</span>}
                  </p>
                )}
                {enviados.length > 0 && (
                  <ol className="flex flex-col gap-2" aria-label="Mensajes recibidos">
                    {enviados.map((m) => (
                      <li key={m.id} className="rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed">
                        <span className="block text-xs font-medium text-muted-foreground">
                          {m.tipo === "seguimiento" ? "Seguimiento" : m.tipo === "respuesta" ? "Respuesta" : "Carsystem"} · {m.por} · {formatoFecha(m.enviado_en)}
                        </span>
                        <span className="whitespace-pre-line">{m.texto}</span>
                      </li>
                    ))}
                  </ol>
                )}
                {c.autoriza_seguimiento && (
                  <p className="text-xs text-muted-foreground">
                    {c.baja ? "Te diste de baja: no recibirás más seguimientos." : (
                      <>
                        Recibes hasta 2 seguimientos.{" "}
                        <Link href={c.enlaceBaja} className="font-medium text-primary underline underline-offset-4">Darme de baja</Link>
                      </>
                    )}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
