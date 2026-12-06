"use client"

import { useState, useTransition } from "react"
import { CheckCircle2, Clock, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cotizar } from "@/lib/actions"
import { etiquetaCanal, formatoFecha, formatoPesos } from "@/lib/format"
import { CANALES, type Canal, type ReferenciaPublica, type TipoCliente } from "@/lib/types"
import { cn } from "@/lib/utils"

type Respuesta = { id: string; sinStock: boolean; precio: number | null; vigenciaHasta: string | null }

export function FormularioCotizacion({ referencia }: { referencia: ReferenciaPublica | null }) {
  const [tipo, setTipo] = useState<TipoCliente>("particular")
  const [canal, setCanal] = useState<Canal>("whatsapp")
  const [mensaje, setMensaje] = useState("")
  const [autoriza, setAutoriza] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  const [enviando, startTransition] = useTransition()

  if (!referencia) {
    return (
      <div className="rounded-2xl border border-dashed border-input p-6 text-sm leading-relaxed text-muted-foreground">
        Elige una referencia del catálogo para cotizar.
      </div>
    )
  }

  if (respuesta) return <ResultadoCotizacion respuesta={respuesta} nombre={referencia.nombre} onOtra={() => setRespuesta(null)} />

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const r = await cotizar({ referenciaId: referencia!.id, tipoCliente: tipo, canal, autorizacion1581: autoriza, mensaje })
      if (r.ok) setRespuesta(r.data)
      else setError(r.error)
    })
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">Cotizar</span>
        <h2 className="text-lg font-bold leading-snug text-primary">{referencia.nombre}</h2>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">¿Para quién es?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["particular", "taller"] as const).map((t) => (
            <label
              key={t}
              className={cn(
                "flex cursor-pointer items-center justify-center rounded-lg px-3 py-2 text-sm font-medium ring-1 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-accent",
                tipo === t ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-input hover:bg-muted",
              )}
            >
              <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
              {t === "taller" ? "Taller" : "Particular"}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="canal">¿Por dónde te respondemos?</Label>
        <select
          id="canal"
          value={canal}
          onChange={(e) => setCanal(e.target.value as Canal)}
          className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {CANALES.map((c) => <option key={c} value={c}>{etiquetaCanal[c]}</option>)}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="mensaje">Cuéntanos del carro o el síntoma <span className="font-normal text-muted-foreground">(opcional)</span></Label>
        <Textarea id="mensaje" rows={3} maxLength={500} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Ej.: chilla al frenar, Logan 2018" />
      </div>

      <div className="flex items-start gap-2.5">
        <Checkbox id="ley1581" checked={autoriza} onCheckedChange={(v) => setAutoriza(v === true)} className="mt-0.5" />
        <Label htmlFor="ley1581" className="text-xs font-normal leading-relaxed text-muted-foreground">
          Autorizo a Carsystem a tratar mis datos para responder esta cotización (Ley 1581 de 2012).
        </Label>
      </div>

      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

      <Button type="submit" disabled={enviando || !autoriza} className="h-10 bg-accent text-accent-foreground hover:bg-accent/90">
        {enviando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {enviando ? "Cotizando…" : "Cotizar ahora"}
      </Button>
    </form>
  )
}

function ResultadoCotizacion({ respuesta, nombre, onOtra }: { respuesta: Respuesta; nombre: string; onOtra: () => void }) {
  const conPrecio = !respuesta.sinStock && respuesta.precio !== null
  return (
    <div
      role="status"
      className={cn("flex flex-col gap-4 rounded-2xl p-6 ring-1", conPrecio ? "bg-success-soft ring-success/25" : "bg-warning-soft ring-accent/30")}
    >
      <span className={cn("flex items-center gap-2 text-sm font-semibold", conPrecio ? "text-success" : "text-accent")}>
        {conPrecio ? <CheckCircle2 className="size-5" aria-hidden="true" /> : <Clock className="size-5" aria-hidden="true" />}
        {conPrecio ? "Disponible en bodega" : "Lo estamos buscando"}
      </span>
      <h2 className="text-lg font-bold leading-snug text-primary">{nombre}</h2>
      {conPrecio ? (
        <>
          <p className="font-heading text-4xl font-extrabold tracking-tight text-primary">{formatoPesos(respuesta.precio!)}</p>
          <p className="text-sm leading-relaxed text-foreground">
            Precio válido hasta el <b>{formatoFecha(respuesta.vigenciaHasta!)}</b>.
          </p>
        </>
      ) : (
        <p className="text-sm leading-relaxed text-foreground">
          No la tenemos en bodega ahora. Un asesor confirma disponibilidad y precio con proveedores y te responde en este mismo hilo.
        </p>
      )}
      <p className="font-mono text-xs text-muted-foreground">Hilo #{respuesta.id.slice(0, 8)}</p>
      <Button variant="outline" onClick={onOtra} className="self-start bg-card">Hacer otra cotización</Button>
    </div>
  )
}
