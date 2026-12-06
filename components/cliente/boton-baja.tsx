"use client"

import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { darDeBaja } from "@/lib/actions/cotizacion"

export function BotonBaja({ id, token }: { id: string; token: string }) {
  const [estado, setEstado] = useState<{ ok: boolean; texto: string } | null>(null)
  const [pendiente, startTransition] = useTransition()

  if (estado) {
    return <p role="status" className={estado.ok ? "font-medium text-success" : "font-medium text-destructive"}>{estado.texto}</p>
  }
  return (
    <Button
      disabled={pendiente}
      onClick={() =>
        startTransition(async () => {
          const r = await darDeBaja(id, token)
          setEstado(r.ok ? { ok: true, texto: "Listo. No recibirás más seguimientos de este hilo." } : { ok: false, texto: r.error })
        })
      }
      className="self-center"
    >
      Confirmar baja
    </Button>
  )
}
