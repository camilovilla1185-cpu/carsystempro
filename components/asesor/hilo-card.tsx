"use client"

import { useState, useTransition } from "react"
import { Check, Copy, Loader2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { HiloTimeline } from "@/components/hilo-timeline"
import { cerrar, confirmarPrecio, generarBorradorIA } from "@/lib/actions"
import { etiquetaCanal, formatoDuracion, formatoFecha, formatoPesos } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { HiloAsesor } from "./bandeja-asesor"

export function HiloCard({ hilo }: { hilo: HiloAsesor }) {
  const { cot, ref, piso, sugerido, eventos } = hilo
  const [precio, setPrecio] = useState(String(cot.precio ?? sugerido))
  const [motivo, setMotivo] = useState("")
  const [borrador, setBorrador] = useState(cot.borrador_ia ?? "")
  const [error, setError] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [accion, setAccion] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const precioNum = Number(precio)
  const bajoPiso = precio !== "" && precioNum < piso
  const margen = precioNum > 0 ? Math.round(((precioNum - ref.costo) / precioNum) * 100) : null
  const cerrada = cot.estado === "ganada" || cot.estado === "perdida"

  function ejecutar(nombre: string, fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null)
    setAccion(nombre)
    startTransition(async () => {
      const r = await fn()
      if (!r.ok) setError(r.error ?? "Algo salió mal.")
      setAccion(null)
    })
  }

  async function copiar() {
    await navigator.clipboard.writeText(borrador)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 1500)
  }

  return (
    <article className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border">
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="font-mono">#{cot.id.slice(0, 8)}</span>
          <EstadoBadge estado={cot.estado} />
        </div>
        <h2 className="text-base font-bold leading-snug text-primary">{ref.nombre}</h2>
        <p className="text-sm text-muted-foreground">
          {ref.marca} {ref.linea}{ref.anio ? ` ${ref.anio}` : ""} · {cot.tipo_cliente} · {etiquetaCanal[cot.canal]} · {formatoFecha(cot.creada_en)}
        </p>
      </header>

      {cot.mensaje && <blockquote className="rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed">{`"${cot.mensaje}"`}</blockquote>}
      {ref.nota_asesoria && (
        <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm font-medium text-accent">Verificar: {ref.nota_asesoria}</p>
      )}

      <dl className="grid grid-cols-3 gap-2 text-xs">
        <Dato label="Costo" valor={formatoPesos(ref.costo)} />
        <Dato label="Piso mínimo" valor={formatoPesos(piso)} />
        <Dato label="Existencias" valor={String(ref.existencias)} />
      </dl>

      {cot.estado === "pendiente" && (
        <section aria-label="Borrador de respuesta" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Borrador de respuesta</span>
            <Button
              size="sm"
              variant="outline"
              disabled={accion !== null}
              onClick={() =>
                ejecutar("ia", async () => {
                  const r = await generarBorradorIA(cot.id)
                  if (r.ok) setBorrador(r.data.borrador)
                  return r
                })
              }
            >
              {accion === "ia" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
              {borrador ? "Regenerar con IA" : "Redactar con IA"}
            </Button>
          </div>
          {borrador ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`borrador-${cot.id}`} className="sr-only">Borrador editable</Label>
              <Textarea id={`borrador-${cot.id}`} rows={5} value={borrador} onChange={(e) => setBorrador(e.target.value)} />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>La IA no incluye precios; tú los confirmas abajo.</span>
                <button type="button" onClick={copiar} className="flex items-center gap-1 font-medium text-primary hover:underline">
                  {copiado ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copiado ? "Copiado" : "Copiar"}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      )}

      {!cerrada && (
        <section aria-label="Precio" className="flex flex-col gap-2">
          <Label htmlFor={`precio-${cot.id}`}>{cot.estado === "pendiente" ? "Precio a confirmar" : "Precio confirmado"}</Label>
          <div className="flex gap-2">
            <Input
              id={`precio-${cot.id}`}
              inputMode="numeric"
              value={precio}
              onChange={(e) => setPrecio(e.target.value.replace(/\D/g, ""))}
              aria-invalid={bajoPiso}
              aria-describedby={`precio-ayuda-${cot.id}`}
              className="h-9"
            />
            <Button
              disabled={accion !== null || bajoPiso || !precio}
              onClick={() => ejecutar("precio", () => confirmarPrecio(cot.id, precioNum))}
              className="h-9"
            >
              {accion === "precio" && <Loader2 className="animate-spin" aria-hidden="true" />}
              {cot.estado === "pendiente" ? "Confirmar" : "Ajustar"}
            </Button>
          </div>
          <p id={`precio-ayuda-${cot.id}`} className={cn("text-xs", bajoPiso ? "text-destructive" : "text-muted-foreground")}>
            {bajoPiso
              ? `Por debajo del piso (${formatoPesos(piso)}).`
              : `Sugerido ${formatoPesos(sugerido)}${margen !== null ? ` · margen ${margen}%` : ""}`}
            {cot.vigencia_hasta && !bajoPiso ? ` · vigente hasta ${formatoFecha(cot.vigencia_hasta)}` : ""}
          </p>
        </section>
      )}

      {cot.estado === "respondida" && (
        <section aria-label="Cerrar hilo" className="flex flex-col gap-2">
          <Label htmlFor={`motivo-${cot.id}`}>Motivo de cierre</Label>
          <Input id={`motivo-${cot.id}`} value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej.: aceptó precio de taller" className="h-9" />
          <div className="grid grid-cols-2 gap-2">
            <Button
              disabled={accion !== null || motivo.trim().length < 3}
              onClick={() => ejecutar("ganada", () => cerrar(cot.id, "ganada", motivo))}
              className="bg-success text-primary-foreground hover:bg-success/90"
            >
              Ganada
            </Button>
            <Button variant="outline" disabled={accion !== null || motivo.trim().length < 3} onClick={() => ejecutar("perdida", () => cerrar(cot.id, "perdida", motivo))}>
              Perdida
            </Button>
          </div>
        </section>
      )}

      {cerrada && (
        <p className="text-sm leading-relaxed">
          <b>{cot.precio ? formatoPesos(cot.precio) : "Sin precio"}</b> · {cot.motivo}
          {cot.respondida_en && <span className="block text-xs text-muted-foreground">Respuesta: {formatoDuracion(cot.creada_en, cot.respondida_en)}</span>}
        </p>
      )}

      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}

      <HiloTimeline eventos={eventos} />
    </article>
  )
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="rounded-lg bg-muted px-2.5 py-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold text-foreground">{valor}</dd>
    </div>
  )
}

const ESTILO_ESTADO: Record<string, string> = {
  pendiente: "bg-warning-soft text-accent",
  respondida: "bg-secondary text-primary",
  ganada: "bg-success-soft text-success",
  perdida: "bg-muted text-muted-foreground",
}

function EstadoBadge({ estado }: { estado: string }) {
  return <span className={cn("rounded-full px-2 py-0.5 font-semibold capitalize", ESTILO_ESTADO[estado])}>{estado}</span>
}
