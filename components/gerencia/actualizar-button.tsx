"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ActualizarButton() {
  const router = useRouter()
  const [pendiente, startTransition] = useTransition()
  return (
    <Button variant="outline" disabled={pendiente} onClick={() => startTransition(() => router.refresh())} className="bg-card">
      <RefreshCw className={cn(pendiente && "animate-spin")} aria-hidden="true" />
      Actualizar
    </Button>
  )
}
