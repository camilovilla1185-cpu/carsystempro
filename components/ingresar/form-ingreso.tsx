"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ingresar } from "@/lib/actions/sesion"

export function FormIngreso() {
  const router = useRouter()
  const [correo, setCorreo] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pendiente, startTransition] = useTransition()

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const r = await ingresar(correo)
      if (!r.ok) setError(r.error)
      else router.refresh()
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
          Continuar
        </Button>
      </form>

      <section aria-labelledby="titulo-prueba" className="flex flex-col gap-2 rounded-2xl bg-secondary p-5">
        <h2 id="titulo-prueba" className="text-sm font-semibold text-primary">Cuenta de prueba para el jurado</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Ingresa con <span className="font-mono text-foreground">prueba@carsystem.test</span> y escanea el QR con Google Authenticator,
          Microsoft Authenticator o Authy. Ya dentro, el selector «Ver como» del encabezado cambia entre cliente, asesor y gerencia.
          Prueba con <span className="font-mono text-foreground">externo@gmail.com</span> para ver el rechazo.
        </p>
      </section>
    </div>
  )
}
