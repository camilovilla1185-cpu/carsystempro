"use client"

import { useState, useTransition } from "react"
import { Loader2, Send, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { HiloTimeline } from "@/components/hilo-timeline"
import { cerrar, confirmarPrecio, enviarAlCliente, generarBorradorIA } from "@/lib/actions/cotizacion"
import { etiquetaCanal, formatoFecha, formatoPesos } from "@/lib/format"
import { MAX_SEGUIMIENTOS, type Estado } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { HiloAsesor } from "./bandeja-asesor"

const ESTADO: Record<Estado, { label: string; clase: string }> = {
  pendiente: { label: "Pendiente", clase: "bg-warning-soft text-accent" },
  respondida: { label: "Con precio", clase: "bg-secondary text-primary" },
  ganada: { label: "Ganada", clase: "bg-success-soft text-success" },
  perdida: { label: "Perdida", clase: "bg-muted text-muted-foreground" },
}

export function HiloCard({ hilo }: { hilo: HiloAsesor }) {
  const { cot, ref, piso, sugerido, eventos } = hilo
  const cerrada = cot.estado === "ganada" || cot.estado === "perdida"
  const respuestas = cot.mensajes.filter((m) => m.tipo === "respuesta").length
  const seguimientos = cot.mensajes.filter((m) => m.tipo === "seguimiento").length
  const bloqueoSeguimiento = respuestas > 0 && (!cot.autoriza_seguimiento || cot.baja || seguimientos >= MAX_SEGUIMIENTOS)

  const [texto, setTexto] = useState(cot.borrador_estado === "BORRADOR_IA" ? (cot.borrador_ia ?? "") : "")
  const [esBorradorIA, setEsBorradorIA] = useState(cot.borrador_estado === "BORRADOR_IA")
  const [precio, setPrecio] = useState(String(sugerido))
  const [motivo, setMotivo] = useState("")
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const [accion, setAccion] = useState<string | null>(null)
  const [pendiente, startTransition] = useTransition()

  function ejecutar(nombre: string, fn: () => Promise<{ ok: boolean; error?: string }>, exito: string, despues?: () => void) {
    setAviso(null)
    setAccion(nombre)
    startTransition(async () => {
      const r = await fn()
      setAccion(null)
      if (r.ok) {
        setAviso({ ok: true, texto: exito })
        despues?.()
      } else setAviso({ ok: false, texto: r.error ?? "Error" })
    })
  }

  const cargando = (n: string) => pendiente && accion === n
  const precioNum = Number(precio)
  const bajoPiso = Number.isFinite(precioNum) && precioNum < piso

  return (
    <article className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-mono text-xs text-muted-foreground">#{cot.id.slice(0, 8)}</span>
          <h3 className="font-bold leading-snug text-primary">{ref.nombre} <span className="font-normal text-muted-foreground">x{cot.cantidad}</span></h3>
          <p className="text-sm text-muted-foreground">
            {cot.cliente_nombre} · {cot.tipo_cliente} · {etiquetaCanal[cot.canal]} · {formatoFecha(cot.creada_en)}
          </p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", ESTADO[cot.estado].clase)}>{ESTADO[cot.estado].label}</span>
      </header>

      {cot.mensaje && <p className="rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed">{`"${cot.mensaje}"`}</p>}

      <dl className="grid grid-cols-3 gap-2 text-xs">
        {[
          ["Costo", formatoPesos(ref.costo)],
          ["Piso mínimo", formatoPesos(piso)],
          ["Existencias", String(ref.existencias)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-muted px-2.5 py-1.5">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-semibold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="text-xs text-muted-foreground">
        Seguimiento: {cot.autoriza_seguimiento ? (cot.baja ? "se dio de baja" : `autorizado · ${seguimientos}/${MAX_SEGUIMIENTOS} usados`) : "no autorizado"}
      </p>

      {cot.mensajes.length > 0 && (
        <ol aria-label="Mensajes enviados al cliente" className="flex flex-col gap-2">
          {cot.mensajes.map((m) => (
            <li key={m.id} className="rounded-lg border border-border px-3 py-2 text-xs leading-relaxed">
              <span className="font-semibold text-primary">{m.tipo === "seguimiento" ? "Seguimiento" : m.tipo === "respuesta" ? "Respuesta" : "Sistema"}</span>
              <span className="text-muted-foreground"> · {m.origen === "ia_aprobada" ? "IA aprobada" : m.origen} · {m.por}</span>
              <span className="mt-1 block whitespace-pre-line text-foreground">{m.texto}</span>
            </li>
          ))}
        </ol>
      )}

      {!cerrada && !bloqueoSeguimiento && (
        <section className="flex flex-col gap-2" aria-label="Redactar mensaje">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={`borrador-${cot.id}`} className="flex items-center gap-2">
              {respuestas > 0 ? `Seguimiento ${seguimientos + 1}/${MAX_SEGUIMIENTOS}` : "Respuesta al cliente"}
              {esBorradorIA && <span className="rounded bg-warning-soft px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent">BORRADOR_IA · no visible al cliente</span>}
            </Label>
            <Button
              size="sm"
              variant="outline"
              disabled={pendiente}
              onClick={() =>
                ejecutar("ia", async () => {
                  const r = await generarBorradorIA(cot.id)
                  if (r.ok) {
                    setTexto(r.data.borrador)
                    setEsBorradorIA(true)
                  }
                  return r
                }, "Borrador listo. Revísalo antes de enviarlo.")
              }
            >
              {cargando("ia") ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
              {texto ? "Regenerar con IA" : "Redactar con IA"}
            </Button>
          </div>
          <Textarea
            id={`borrador-${cot.id}`}
            rows={5}
            maxLength={1200}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribe o genera un borrador con IA."
          />
          <Button
            disabled={pendiente || texto.trim().length < 10}
            onClick={() =>
              ejecutar("enviar", () => enviarAlCliente(cot.id, texto), "Mensaje enviado al cliente.", () => {
                setTexto("")
                setEsBorradorIA(false)
              })
            }
            className="self-start bg-primary text-primary-foreground"
          >
            {cargando("enviar") ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
            {esBorradorIA ? "Aprobar y enviar al cliente" : "Enviar al cliente"}
          </Button>
        </section>
      )}
      {!cerrada && bloqueoSeguimiento && (
        <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">No se pueden enviar más mensajes: {cot.baja ? "el cliente se dio de baja" : !cot.autoriza_seguimiento ? "no autorizó seguimiento" : "límite de seguimientos alcanzado"}.</p>
      )}

      {cot.estado === "pendiente" && (
        <section className="flex flex-col gap-2" aria-label="Confirmar precio">
          <Label htmlFor={`precio-${cot.id}`}>Precio por unidad (sugerido {formatoPesos(sugerido)})</Label>
          <div className="flex gap-2">
            <Input
              id={`precio-${cot.id}`}
              type="number"
              inputMode="numeric"
              min={piso}
              step={100}
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              aria-invalid={bajoPiso}
              aria-describedby={`piso-${cot.id}`}
            />
            <Button
              disabled={pendiente || bajoPiso || !precioNum}
              onClick={() => ejecutar("precio", () => confirmarPrecio(cot.id, precioNum), "Precio confirmado.")}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {cargando("precio") && <Loader2 className="animate-spin" aria-hidden="true" />}
              Confirmar
            </Button>
          </div>
          <p id={`piso-${cot.id}`} className={cn("text-xs", bajoPiso ? "font-medium text-destructive" : "text-muted-foreground")}>
            {bajoPiso ? `Bajo el piso de ${formatoPesos(piso)}: el servidor lo rechazará.` : `Nunca por debajo de ${formatoPesos(piso)}.`}
          </p>
        </section>
      )}

      {cot.estado === "respondida" && (
        <section className="flex flex-col gap-2" aria-label="Cerrar hilo">
          <Label htmlFor={`motivo-${cot.id}`}>Cerrar con motivo</Label>
          <Input id={`motivo-${cot.id}`} maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej.: compró en mostrador / precio alto" />
          <div className="flex gap-2">
            <Button disabled={pendiente || motivo.trim().length < 3} onClick={() => ejecutar("ganada", () => cerrar(cot.id, "ganada", motivo), "Hilo cerrado como ganado.")} className="bg-success text-success-foreground hover:bg-success/90">
              {cargando("ganada") && <Loader2 className="animate-spin" aria-hidden="true" />}
              Ganada
            </Button>
            <Button variant="outline" disabled={pendiente || motivo.trim().length < 3} onClick={() => ejecutar("perdida", () => cerrar(cot.id, "perdida", motivo), "Hilo cerrado como perdido.")}>
              {cargando("perdida") && <Loader2 className="animate-spin" aria-hidden="true" />}
              Perdida
            </Button>
          </div>
        </section>
      )}
      {cerrada && cot.motivo && <p className="text-sm text-muted-foreground">Motivo: {cot.motivo}</p>}

      {aviso && <p role="status" className={cn("text-sm font-medium", aviso.ok ? "text-success" : "text-destructive")}>{aviso.texto}</p>}

      <details className="group">
        <summary className="cursor-pointer text-xs font-medium text-primary">Trazabilidad ({eventos.length})</summary>
        <div className="pt-3"><HiloTimeline eventos={eventos} /></div>
      </details>
    </article>
  )
}
