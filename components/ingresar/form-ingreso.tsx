"use client"

import { useState, useTransition } from "react"
import { Loader2, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ingresar, ingresarComoPrueba } from "@/lib/actions/sesion"
import { ROLES } from "@/lib/types"

export function FormIngreso({ siguiente }: { siguiente?: string }) {
  const [correo, setCorreo] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pendiente, startTransition] = useTransition()

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const r = await ingresar(correo, siguiente)
      if (r && !r.ok) setError(r.error)
    })
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-4 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="correo">Correo invitado</Label>
          <Input
            id="correo"
            type="email"
            autoComplete="email"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="nombre@dominio.com"
            aria-invalid={!!error}
            aria-describedby={error ? "error-ingreso" : undefined}
            className="h-10"
          />
        </div>
        {error && (
          <p id="error-ingreso" role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
        <Button type="submit" disabled={pendiente} className="h-10 bg-accent text-accent-foreground hover:bg-accent/90">
          {pendiente && <Loader2 className="animate-spin" aria-hidden="true" />}
          Ingresar
        </Button>
      </form>

      <section aria-labelledby="titulo-prueba" className="flex flex-col gap-3 rounded-2xl bg-secondary p-5">
        <h2 id="titulo-prueba" className="text-sm font-semibold text-primary">Acceso rápido del jurado</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Usuarios de prueba que también están en la lista blanca. Prueba con <span className="font-mono">externo@gmail.com</span> arriba para ver el rechazo.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {ROLES.map((rol) => (
            <Button
              key={rol}
              variant="outline"
              disabled={pendiente}
              onClick={() => startTransition(() => ingresarComoPrueba(rol, siguiente))}
              className="bg-card capitalize"
            >
              {rol}
            </Button>
          ))}
        </div>
      </section>
    </div>
  )
}
