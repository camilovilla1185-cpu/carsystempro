"use client"

import { useOptimistic, useTransition } from "react"
import { setRol } from "@/lib/actions"
import { ROLES, type Rol } from "@/lib/types"
import { cn } from "@/lib/utils"

export function RoleSwitcher({ rol }: { rol: Rol }) {
  const [pendiente, startTransition] = useTransition()
  const [rolVisible, setRolVisible] = useOptimistic(rol)

  return (
    <div role="radiogroup" aria-label="Usuario de prueba" className="flex items-center gap-2 text-xs">
      <span className="text-primary-foreground/70">Usuario de prueba</span>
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
                await setRol(r)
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
