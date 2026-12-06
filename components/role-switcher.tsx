"use client"

import { useOptimistic, useTransition } from "react"
import { usePathname } from "next/navigation"
import { ingresarComoPrueba } from "@/lib/actions/sesion"
import { ROLES, type Rol } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Acceso rápido del jurado: cambia a un usuario de prueba que también está en la lista blanca. */
export function RoleSwitcher({ rol }: { rol: Rol }) {
  const pathname = usePathname()
  const [pendiente, startTransition] = useTransition()
  const [rolVisible, setRolVisible] = useOptimistic(rol)

  return (
    <div role="radiogroup" aria-label="Usuario de prueba" className="flex items-center gap-2 text-xs">
      <span className="hidden text-primary-foreground/70 lg:inline">Usuario de prueba</span>
      <div className={cn("flex rounded-lg bg-primary-foreground/10 p-0.5", pendiente && "opacity-70")}>
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={rolVisible === r}
            onClick={() =>
              startTransition(async () => {
                setRolVisible(r)
                await ingresarComoPrueba(r, pathname)
              })
            }
            className={cn(
              "rounded-md px-2.5 py-1 font-medium capitalize transition-colors",
              rolVisible === r ? "bg-accent text-accent-foreground" : "text-primary-foreground/80 hover:text-primary-foreground",
            )}
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  )
}
