import Link from "next/link"
import { Wrench } from "lucide-react"
import { RoleSwitcher } from "./role-switcher"
import { NavLinks } from "./nav-links"
import type { Rol } from "@/lib/types"

export function SiteHeader({ rol }: { rol: Rol }) {
  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <Wrench className="size-4" aria-hidden="true" />
          </span>
          <span className="font-heading text-base font-bold tracking-tight">
            Carsystem
            <span className="ml-2 hidden font-sans text-xs font-normal text-primary-foreground/70 sm:inline">una solicitud, un hilo</span>
          </span>
        </Link>
        <NavLinks />
        <RoleSwitcher rol={rol} />
      </div>
    </header>
  )
}
