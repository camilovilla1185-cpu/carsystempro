"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/cliente", label: "Cliente" },
  { href: "/asesor", label: "Asesor" },
  { href: "/gerencia", label: "Gerencia" },
  { href: "/seguridad", label: "Seguridad y Nube" },
]

export function NavLinks() {
  const pathname = usePathname()
  return (
    <nav aria-label="Pantallas" className="order-3 flex w-full gap-1 text-sm md:order-none md:w-auto">
      {LINKS.map((l) => {
        const activo = pathname.startsWith(l.href)
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium transition-colors",
              activo ? "bg-primary-foreground/15 text-primary-foreground" : "text-primary-foreground/75 hover:text-primary-foreground",
            )}
          >
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}
