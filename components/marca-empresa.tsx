import { Wrench } from "lucide-react"
import type { Empresa } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Logo subido por gerencia, o el ícono por defecto si aún no hay logo. */
export function MarcaEmpresa({ empresa, className }: { empresa: Empresa; className?: string }) {
  if (empresa.logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/logo?v=${encodeURIComponent(empresa.logo.actualizado_en)}`}
        alt={`Logo de ${empresa.nombre}`}
        className={cn("size-9 rounded-md bg-card object-contain p-0.5", className)}
      />
    )
  }
  return (
    <span className={cn("flex size-9 items-center justify-center rounded-md bg-accent text-accent-foreground", className)}>
      <Wrench className="size-4" aria-hidden="true" />
    </span>
  )
}
