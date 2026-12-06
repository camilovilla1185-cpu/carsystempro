"use client"

import { useState, useTransition } from "react"
import { CheckCircle2, Clock, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cotizar } from "@/lib/actions/cotizacion"
import { etiquetaCanal, formatoFecha, formatoPesos } from "@/lib/format"
import { CANALES, type Canal, type ReferenciaPublica, type TipoCliente } from "@/lib/types"
import { cn } from "@/lib/utils"
import { CANTIDAD_MAX, validarSolicitud, type SolicitudCotizacion } from "@/lib/validacion"

type Respuesta = { id: string; sinStock: boolean; precio: number | null; cantidad: number; vigenciaHasta: string | null }
export type Contacto = { nombre: string; correo: string }

export function FormularioCotizacion({ referencia, contacto }: { referencia: ReferenciaPublica | null; contacto: Contacto }) {
  const [nombre, setNombre] = useState(contacto.nombre)
  const [correo, setCorreo] = useState(contacto.correo)
  const [cantidad, setCantidad] = useState("1")
  const [tipo, setTipo] = useState<TipoCliente>("particular")
  const [canal, setCanal] = useState<Canal>("whatsapp")
  const [mensaje, setMensaje] = useState("")
  // Control 3: ambas autorizaciones desmarcadas por defecto e independientes.
  const [ley1581, setLey1581] = useState(false)
  const [seguimiento, setSeguimiento] = useState(false)
  const [errores, setErrores] = useState<Record<string, string>>({})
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
    const solicitud: SolicitudCotizacion = {
      referenciaId: referencia!.id,
      nombre,
      correo,
      cantidad: Number(cantidad),
      tipoCliente: tipo,
      canal,
      autorizacion1581: ley1581,
      autorizaSeguimiento: seguimiento,
      mensaje,
    }
    const locales = validarSolicitud(solicitud)
    setErrores(locales)
    if (Object.keys(locales).length) return
    startTransition(async () => {
      const r = await cotizar(solicitud)
      if (r.ok) setRespuesta(r.data)
      else {
        setError(r.error)
        if (r.campos) setErrores(r.campos)
      }
    })
  }

  const ayuda = (campo: string) =>
    errores[campo] ? <p id={`err-${campo}`} className="text-xs font-medium text-destructive">{errores[campo]}</p> : null
  const invalido = (campo: string) => ({ "aria-invalid": !!errores[campo], "aria-describedby": errores[campo] ? `err-${campo}` : undefined })

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">Solicitar cotización</span>
        <h2 className="text-lg font-bold leading-snug text-primary">{referencia.nombre}</h2>
        <p className="text-xs text-muted-foreground">Los campos con * son obligatorios.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nombre">Nombre *</Label>
          <Input id="nombre" required maxLength={80} autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} {...invalido("nombre")} />
          {ayuda("nombre")}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="correo-cot">Correo *</Label>
          <Input id="correo-cot" type="email" required maxLength={120} autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} {...invalido("correo")} />
          {ayuda("correo")}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cantidad">Cantidad *</Label>
          <Input
            id="cantidad"
            type="number"
            inputMode="numeric"
            min={1}
            max={CANTIDAD_MAX}
            step={1}
            required
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            {...invalido("cantidad")}
          />
          {ayuda("cantidad")}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="canal">Te respondemos por *</Label>
          <select
            id="canal"
            value={canal}
            onChange={(e) => setCanal(e.target.value as Canal)}
            className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            {CANALES.map((c) => <option key={c} value={c}>{etiquetaCanal[c]}</option>)}
          </select>
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">¿Para quién es? *</legend>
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
        <Label htmlFor="mensaje">Cuéntanos del carro o el síntoma <span className="font-normal text-muted-foreground">(opcional)</span></Label>
        <Textarea id="mensaje" rows={3} maxLength={500} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Ej.: chilla al frenar, Logan 2018" />
      </div>

      <div className="flex flex-col gap-3 rounded-xl bg-muted p-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-start gap-2.5">
            <Checkbox id="ley1581" checked={ley1581} onCheckedChange={(v) => setLey1581(v === true)} className="mt-0.5" {...invalido("ley1581")} />
            <Label htmlFor="ley1581" className="text-xs font-normal leading-relaxed text-foreground">
              * Autorizo a Carsystem a tratar mis datos personales únicamente para responder esta cotización, conforme a la Ley 1581 de 2012.
            </Label>
          </div>
          {ayuda("ley1581")}
        </div>
        <div className="flex items-start gap-2.5">
          <Checkbox id="seguimiento" checked={seguimiento} onCheckedChange={(v) => setSeguimiento(v === true)} className="mt-0.5" />
          <Label htmlFor="seguimiento" className="text-xs font-normal leading-relaxed text-muted-foreground">
            Acepto recibir seguimiento comercial (máximo 2 mensajes, con enlace de baja). Opcional.
          </Label>
        </div>
      </div>

      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

      <Button type="submit" disabled={enviando} className="h-10 bg-accent text-accent-foreground hover:bg-accent/90">
        {enviando && <Loader2 className="animate-spin" aria-hidden="true" />}
        {enviando ? "Enviando…" : "Solicitar cotización"}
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
      <h2 className="text-lg font-bold leading-snug text-primary">{nombre} · x{respuesta.cantidad}</h2>
      {conPrecio ? (
        <>
          <p className="font-heading text-4xl font-extrabold tracking-tight text-primary">{formatoPesos(respuesta.precio!)}</p>
          <p className="text-sm leading-relaxed text-foreground">
            Por unidad · total {formatoPesos(respuesta.precio! * respuesta.cantidad)}. Válido hasta el <b>{formatoFecha(respuesta.vigenciaHasta!)}</b>.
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
