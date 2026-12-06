"use client"

import { useRef, useState, useTransition } from "react"
import { Camera, Download, Loader2, RotateCcw, Trash2, Upload } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { crearSnapshot, restaurar, restaurarDesdeArchivo, simularBorrado } from "@/lib/actions/gerencia"
import { formatoHora } from "@/lib/format"
import { cn } from "@/lib/utils"

type SnapshotResumen = { id: string; nombre: string; creado_en: string; cotizaciones: number; referencias: number }

export function PanelRestauracion({ snapshots, puedeRestaurar }: { snapshots: SnapshotResumen[]; puedeRestaurar: boolean }) {
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const [borradoEn, setBorradoEn] = useState<number | null>(null)
  const [pendiente, startTransition] = useTransition()
  const archivo = useRef<HTMLInputElement>(null)

  if (!puedeRestaurar) {
    return (
      <p className="rounded-2xl bg-card p-5 text-sm text-muted-foreground ring-1 ring-border">
        Las operaciones de borrado y restauración son solo para gerencia. Ingresa como gerencia para ejecutarlas.
      </p>
    )
  }

  function correr(fn: () => Promise<{ ok: boolean; error?: string }>, exito: (r: unknown) => string) {
    setAviso(null)
    startTransition(async () => {
      const r = await fn()
      setAviso(r.ok ? { ok: true, texto: exito(r) } : { ok: false, texto: r.error ?? "Error" })
    })
  }

  const inicial = snapshots[0]

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-card p-5 ring-1 ring-border">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={pendiente}
          onClick={() =>
            correr(async () => {
              const r = await simularBorrado()
              if (r.ok) setBorradoEn(performance.now())
              return r
            }, (r) => `Borrado simulado: ${(r as { data: { borradas: number } }).data.borradas} cotizaciones eliminadas. Ahora restaura.`)
          }
          className="border-destructive/40 text-destructive hover:bg-destructive/10"
        >
          <Trash2 aria-hidden="true" /> Simular borrado
        </Button>
        {inicial && (
          <Button
            disabled={pendiente}
            onClick={() =>
              correr(() => restaurar(inicial.id), (r) => {
                const d = (r as { data: { ms: number; cotizaciones: number } }).data
                const total = borradoEn ? ` · ${((performance.now() - borradoEn) / 1000).toFixed(1)} s desde el borrado` : ""
                setBorradoEn(null)
                return `Restaurado el snapshot inicial: ${d.cotizaciones} cotizaciones en ${d.ms} ms${total}.`
              })
            }
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            <RotateCcw aria-hidden="true" /> Restaurar snapshot inicial
          </Button>
        )}
        <Button variant="outline" disabled={pendiente} onClick={() => correr(crearSnapshot, () => "Snapshot creado.")}>
          <Camera aria-hidden="true" /> Tomar snapshot
        </Button>
        <a href="/api/respaldo" download className={buttonVariants({ variant: "outline" })}>
          <Download aria-hidden="true" /> Descargar respaldo JSON
        </a>
        <Button variant="outline" disabled={pendiente} onClick={() => archivo.current?.click()}>
          <Upload aria-hidden="true" /> Restaurar desde archivo
        </Button>
        <input
          ref={archivo}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Archivo de respaldo JSON"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ""
            if (!f) return
            const fd = new FormData()
            fd.set("archivo", f)
            correr(() => restaurarDesdeArchivo(fd), (r) => `Restaurado desde ${f.name}: ${(r as { data: { cotizaciones: number } }).data.cotizaciones} cotizaciones.`)
          }}
        />
      </div>

      {pendiente && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Procesando…</p>}
      {aviso && <p role="status" className={cn("text-sm font-medium", aviso.ok ? "text-success" : "text-destructive")}>{aviso.texto}</p>}

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-primary">Snapshots disponibles</h3>
        <ul className="flex flex-col divide-y divide-border rounded-xl ring-1 ring-border">
          {snapshots.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
              <span className="flex flex-col">
                <span className="font-medium text-foreground">{s.nombre}</span>
                <span className="text-xs text-muted-foreground">{formatoHora(s.creado_en)} · {s.cotizaciones} cotizaciones · {s.referencias} referencias</span>
              </span>
              <Button size="sm" variant="ghost" disabled={pendiente} onClick={() => correr(() => restaurar(s.id), () => `Restaurado «${s.nombre}».`)}>
                Restaurar
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
