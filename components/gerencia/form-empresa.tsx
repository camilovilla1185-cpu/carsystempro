"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { ImageUp, Loader2, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MarcaEmpresa } from "@/components/marca-empresa"
import { actualizarEmpresa } from "@/lib/actions/gerencia"
import type { Empresa } from "@/lib/types"
import { cn } from "@/lib/utils"

const TIPOS = ["image/png", "image/jpeg", "image/webp"]
const MAX_BYTES = 512 * 1024

export function FormEmpresa({ empresa }: { empresa: Empresa }) {
  const [nombre, setNombre] = useState(empresa.nombre)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<string | null>(null)
  const [quitar, setQuitar] = useState(false)
  const [arrastrando, setArrastrando] = useState(false)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const [pendiente, startTransition] = useTransition()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => () => { if (vista) URL.revokeObjectURL(vista) }, [vista])

  function elegir(f: File | undefined) {
    setAviso(null)
    if (!f) return
    if (!TIPOS.includes(f.type)) return setAviso({ ok: false, texto: "Usa PNG, JPG o WEBP (SVG no se acepta por seguridad)." })
    if (f.size > MAX_BYTES) return setAviso({ ok: false, texto: "El logo debe pesar máximo 512 KB." })
    setArchivo(f)
    setQuitar(false)
    setVista(URL.createObjectURL(f))
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const fd = new FormData()
    fd.set("nombre", nombre)
    if (archivo) fd.set("logo", archivo)
    if (quitar) fd.set("quitarLogo", "1")
    startTransition(async () => {
      const r = await actualizarEmpresa(fd)
      if (r.ok) {
        setAviso({ ok: true, texto: "Identidad actualizada en toda la app." })
        setArchivo(null)
        setVista(null)
        setQuitar(false)
      } else setAviso({ ok: false, texto: r.error })
    })
  }

  const actual: Empresa = { nombre: nombre || empresa.nombre, logo: quitar ? null : empresa.logo }

  return (
    <form onSubmit={guardar} className="flex flex-col gap-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold text-primary">Identidad de la empresa</h2>
        <p className="text-sm text-muted-foreground">El logo aparece en el encabezado y en la pantalla de ingreso.</p>
      </div>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex flex-col items-center gap-2">
          {vista ? (
            // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
            <img src={vista} alt="Vista previa del nuevo logo" className="size-24 rounded-xl bg-muted object-contain ring-1 ring-border" />
          ) : (
            <MarcaEmpresa empresa={actual} className="size-24" />
          )}
          <span className="text-xs text-muted-foreground">{vista ? "Sin guardar" : "Actual"}</span>
        </div>

        <div className="flex flex-1 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombre-empresa">Nombre visible</Label>
            <Input id="nombre-empresa" required maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files[0]) }}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
              arrastrando ? "border-accent bg-warning-soft" : "border-input",
            )}
          >
            <ImageUp className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-foreground">Arrastra tu logo aquí o</p>
            <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>Elegir archivo</Button>
            <input
              ref={input}
              id="logo"
              type="file"
              accept={TIPOS.join(",")}
              className="sr-only"
              aria-label="Subir logo de la empresa"
              onChange={(e) => elegir(e.target.files?.[0])}
            />
            <p className="text-xs text-muted-foreground">PNG, JPG o WEBP · máx. 512 KB · se valida la firma del archivo</p>
            {archivo && <p className="text-xs font-medium text-primary">{archivo.name}</p>}
          </div>

          {empresa.logo && !archivo && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={quitar} onChange={(e) => setQuitar(e.target.checked)} className="size-4 accent-destructive" />
              <Trash2 className="size-4" aria-hidden="true" /> Quitar logo actual
            </label>
          )}
        </div>
      </div>

      {aviso && <p role="status" className={cn("text-sm font-medium", aviso.ok ? "text-success" : "text-destructive")}>{aviso.texto}</p>}

      <Button type="submit" disabled={pendiente} className="self-start bg-accent text-accent-foreground hover:bg-accent/90">
        {pendiente && <Loader2 className="animate-spin" aria-hidden="true" />}
        Guardar identidad
      </Button>
    </form>
  )
}
