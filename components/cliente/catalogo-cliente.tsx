"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { etiquetaCategoria } from "@/lib/format"
import type { ReferenciaPublica } from "@/lib/types"
import { cn } from "@/lib/utils"
import { FormularioCotizacion, type Contacto } from "./formulario-cotizacion"

const UNIVERSAL = "Universal"

const selectClass =
  "h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"

export function CatalogoCliente({ referencias, contacto }: { referencias: ReferenciaPublica[]; contacto: Contacto }) {
  const [texto, setTexto] = useState("")
  const [marca, setMarca] = useState("")
  const [linea, setLinea] = useState("")
  const [anio, setAnio] = useState("")
  const [seleccionId, setSeleccionId] = useState<string | null>(null)

  const marcas = useMemo(() => [...new Set(referencias.map((r) => r.marca).filter((m) => m !== UNIVERSAL))].sort(), [referencias])
  const lineas = useMemo(
    () => [...new Set(referencias.filter((r) => r.marca === marca).map((r) => r.linea))].sort(),
    [referencias, marca],
  )

  const filtradas = useMemo(() => {
    const q = texto.trim().toLowerCase()
    return referencias.filter((r) => {
      const universal = r.marca === UNIVERSAL
      if (q && !`${r.nombre} ${r.categoria} ${r.marca} ${r.linea}`.toLowerCase().includes(q)) return false
      if (marca && !universal && r.marca !== marca) return false
      if (linea && !universal && r.linea !== linea) return false
      if (anio && !universal && Math.abs(r.anio - Number(anio)) > 2) return false
      return true
    })
  }, [referencias, texto, marca, linea, anio])

  const seleccion = referencias.find((r) => r.id === seleccionId) ?? null

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <section aria-label="Catálogo" className="flex flex-col gap-4">
        <div className="grid gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border sm:grid-cols-4">
          <div className="relative sm:col-span-4">
            <Label htmlFor="buscar" className="sr-only">Buscar repuesto</Label>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="buscar" placeholder="Buscar: pastillas, alternador, filtro…" value={texto} onChange={(e) => setTexto(e.target.value)} className="h-9 pl-8" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="marca">Marca</Label>
            <select id="marca" className={selectClass} value={marca} onChange={(e) => { setMarca(e.target.value); setLinea("") }}>
              <option value="">Todas</option>
              {marcas.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="linea">Línea</Label>
            <select id="linea" className={selectClass} value={linea} onChange={(e) => setLinea(e.target.value)} disabled={!marca}>
              <option value="">Todas</option>
              {lineas.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="anio">Año</Label>
            <Input id="anio" inputMode="numeric" placeholder="2018" maxLength={4} value={anio} onChange={(e) => setAnio(e.target.value.replace(/\D/g, ""))} className="h-9" />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => { setTexto(""); setMarca(""); setLinea(""); setAnio("") }}
              className="h-9 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground" aria-live="polite">
          {filtradas.length} {filtradas.length === 1 ? "referencia" : "referencias"}
        </p>

        <ul className="grid gap-3 sm:grid-cols-2">
          {filtradas.map((r) => {
            const activa = r.id === seleccionId
            return (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={activa}
                  onClick={() => setSeleccionId(r.id)}
                  className={cn(
                    "flex w-full flex-col gap-3 rounded-xl bg-card p-4 text-left shadow-sm ring-1 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    activa ? "ring-2 ring-accent" : "ring-border",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{etiquetaCategoria[r.categoria] ?? r.categoria}</span>
                    <DisponibilidadBadge existencias={r.existencias} />
                  </div>
                  <span className="font-heading text-base font-bold leading-snug text-primary">{r.nombre}</span>
                  <span className="text-sm text-muted-foreground">
                    {r.marca === UNIVERSAL ? "Universal (verifica compatibilidad)" : `${r.marca} ${r.linea} · ${r.anio}`}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {filtradas.length === 0 && (
          <p className="rounded-xl bg-card p-6 text-sm leading-relaxed text-muted-foreground ring-1 ring-border">
            No encontramos esa combinación. Igual puedes escribirnos por WhatsApp y un asesor la busca con proveedores.
          </p>
        )}
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <FormularioCotizacion key={seleccion?.id ?? "vacio"} referencia={seleccion} contacto={contacto} />
      </aside>
    </div>
  )
}

function DisponibilidadBadge({ existencias }: { existencias: number }) {
  return existencias > 0 ? (
    <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">En bodega</span>
  ) : (
    <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-accent">Bajo pedido</span>
  )
}
