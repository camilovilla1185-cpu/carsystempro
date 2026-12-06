"use client"

import { useState, useTransition } from "react"
import { KeyRound, Loader2, ShieldAlert, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cancelarIngreso, verificarCodigo } from "@/lib/actions/sesion"

type Props = {
  correo: string
  siguiente?: string
  inscripcion: { qr: string; clave: string } | null
}

export function FormCodigo({ correo, siguiente, inscripcion }: Props) {
  const [codigo, setCodigo] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pendiente, startTransition] = useTransition()

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      const r = await verificarCodigo(codigo, siguiente)
      if (r && !r.ok) {
        setError(r.error)
        setCodigo("")
      }
    })
  }

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border">
      <p className="text-sm text-muted-foreground">
        Ingresando como <b className="font-mono text-foreground">{correo}</b>
      </p>

      {inscripcion ? (
        <section aria-labelledby="titulo-activar" className="flex flex-col gap-3">
          <h2 id="titulo-activar" className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Smartphone className="size-4" aria-hidden="true" />
            Activa el doble factor (solo la primera vez)
          </h2>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm leading-relaxed text-foreground">
            <li>Abre Google Authenticator, Microsoft Authenticator o Authy.</li>
            <li>Escanea este código QR o escribe la clave manual.</li>
            <li>Escribe abajo el código de 6 dígitos que aparece.</li>
          </ol>
          <div className="flex flex-col items-center gap-3 rounded-xl bg-muted p-4 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el servidor */}
            <img src={inscripcion.qr} alt={`Código QR para registrar ${correo} en tu app autenticadora`} width={160} height={160} className="rounded-lg bg-card p-1" />
            <div className="flex min-w-0 flex-col gap-1 text-center sm:text-left">
              <span className="text-xs font-medium text-muted-foreground">Clave manual (tipo: basada en tiempo)</span>
              <code className="break-all font-mono text-sm font-semibold text-primary">{inscripcion.clave}</code>
              <span className="text-xs leading-relaxed text-muted-foreground">El QR no se vuelve a mostrar después de activarlo.</span>
            </div>
          </div>
        </section>
      ) : (
        <p className="flex items-start gap-2 text-sm leading-relaxed text-foreground">
          <KeyRound className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
          Abre tu app autenticadora y escribe el código actual de {"Carsystem"}.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="codigo">Código de 6 dígitos</Label>
        <Input
          id="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          autoFocus
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="123456"
          aria-invalid={!!error}
          aria-describedby={error ? "error-codigo" : undefined}
          className="h-12 text-center font-mono text-2xl tracking-[0.5em]"
        />
      </div>

      {error && (
        <p id="error-codigo" role="alert" className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={pendiente || codigo.length !== 6} className="h-10 bg-accent text-accent-foreground hover:bg-accent/90">
          {pendiente && <Loader2 className="animate-spin" aria-hidden="true" />}
          {inscripcion ? "Activar e ingresar" : "Verificar e ingresar"}
        </Button>
        <Button type="button" variant="ghost" disabled={pendiente} onClick={() => startTransition(() => cancelarIngreso())}>
          Usar otro correo
        </Button>
      </div>
    </form>
  )
}
