"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { reiniciarDobleFactor } from "@/lib/actions/sesion"
import { formatoFecha } from "@/lib/format"

type Fila = { correo: string; nombre: string; rol: string; grupo: string; activado_en: string | null }

export function PanelDobleFactor({ filas, puedeAdministrar }: { filas: Fila[]; puedeAdministrar: boolean }) {
  const router = useRouter()
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [enCurso, setEnCurso] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  function reiniciar(correo: string) {
    setEnCurso(correo)
    startTransition(async () => {
      const r = await reiniciarDobleFactor(correo)
      setMensaje(r.ok ? `Doble factor reiniciado para ${correo}: verá un QR nuevo en su próximo ingreso.` : r.error)
      setEnCurso(null)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">Lista blanca y estado del doble factor</caption>
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Correo</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Rol</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Doble factor</th>
              {puedeAdministrar && <th scope="col" className="px-4 py-2.5 font-medium"><span className="sr-only">Acciones</span></th>}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.correo} className="border-t border-border">
                <td className="px-4 py-2.5">
                  <span className="block font-mono text-xs text-foreground">{f.correo}</span>
                  <span className="text-xs text-muted-foreground">{f.nombre}</span>
                </td>
                <td className="px-4 py-2.5 capitalize text-foreground">{f.rol}</td>
                <td className="px-4 py-2.5">
                  {f.grupo === "rol" ? (
                    <span className="text-xs text-muted-foreground">Solo «Ver como» (sin ingreso directo)</span>
                  ) : f.activado_en ? (
                    <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">Activo desde {formatoFecha(f.activado_en)}</span>
                  ) : (
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">Se activa en el primer ingreso</span>
                  )}
                </td>
                {puedeAdministrar && (
                  <td className="px-4 py-2.5 text-right">
                    {f.activado_en && f.grupo !== "rol" && (
                      <Button size="sm" variant="ghost" disabled={enCurso === f.correo} onClick={() => reiniciar(f.correo)}>
                        {enCurso === f.correo && <Loader2 className="animate-spin" aria-hidden="true" />}
                        Reiniciar
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {mensaje && <p role="status" className="text-sm text-primary">{mensaje}</p>}
    </div>
  )
}
