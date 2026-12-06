"use client"

import { useState, useTransition } from "react"
import { Loader2, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { actualizarTarifa } from "@/lib/actions/gerencia"
import { formatoPesos } from "@/lib/format"
import type { Referencia } from "@/lib/types"
import { cn } from "@/lib/utils"

export function TablaTarifas({ referencias, editable }: { referencias: Referencia[]; editable: boolean }) {
  return (
    <section aria-labelledby="titulo-tarifas" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="titulo-tarifas" className="text-xl font-bold text-primary">Tarifas</h2>
        {!editable && (
          <span className="flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
            <Lock className="size-3.5" aria-hidden="true" /> Solo lectura · solo gerencia edita precios y márgenes
          </span>
        )}
      </div>
      <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Referencia</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Costo</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Precio de lista</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Margen mín.</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Stock</th>
              {editable && <th scope="col" className="px-4 py-2.5"><span className="sr-only">Acciones</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {referencias.map((r) => (editable ? <FilaEditable key={r.id} referencia={r} /> : (
              <tr key={r.id}>
                <td className="px-4 py-2.5 font-medium text-foreground">{r.nombre}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{formatoPesos(r.costo)}</td>
                <td className="px-4 py-2.5">{formatoPesos(r.precio_lista)}</td>
                <td className="px-4 py-2.5">{r.margen_minimo_pct} %</td>
                <td className="px-4 py-2.5">{r.existencias}</td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function FilaEditable({ referencia: r }: { referencia: Referencia }) {
  const [precio, setPrecio] = useState(String(r.precio_lista))
  const [margen, setMargen] = useState(String(r.margen_minimo_pct))
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const [pendiente, startTransition] = useTransition()
  const cambio = Number(precio) !== r.precio_lista || Number(margen) !== r.margen_minimo_pct

  return (
    <tr>
      <td className="px-4 py-2.5 font-medium text-foreground">
        {r.nombre}
        {aviso && <span role="status" className={cn("block text-xs font-normal", aviso.ok ? "text-success" : "text-destructive")}>{aviso.texto}</span>}
      </td>
      <td className="px-4 py-2.5 text-muted-foreground">{formatoPesos(r.costo)}</td>
      <td className="px-4 py-2.5">
        <Input aria-label={`Precio de lista de ${r.nombre}`} type="number" min={1} step={100} value={precio} onChange={(e) => setPrecio(e.target.value)} className="h-8 w-32" />
      </td>
      <td className="px-4 py-2.5">
        <Input aria-label={`Margen mínimo de ${r.nombre}`} type="number" min={0} max={300} step={0.5} value={margen} onChange={(e) => setMargen(e.target.value)} className="h-8 w-20" />
      </td>
      <td className="px-4 py-2.5">{r.existencias}</td>
      <td className="px-4 py-2.5 text-right">
        <Button
          size="sm"
          variant="outline"
          disabled={!cambio || pendiente}
          onClick={() =>
            startTransition(async () => {
              const res = await actualizarTarifa(r.id, Number(precio), Number(margen))
              setAviso(res.ok ? { ok: true, texto: "Guardado y auditado." } : { ok: false, texto: res.error })
            })
          }
        >
          {pendiente && <Loader2 className="animate-spin" aria-hidden="true" />}
          Guardar
        </Button>
      </td>
    </tr>
  )
}
