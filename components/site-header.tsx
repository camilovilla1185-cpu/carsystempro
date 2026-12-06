import Link from "next/link"
import { LogOut } from "lucide-react"
import { salir } from "@/lib/actions/sesion"
import type { Empresa, Sesion } from "@/lib/types"
import { MarcaEmpresa } from "./marca-empresa"
import { NavLinks } from "./nav-links"
import { RoleSwitcher } from "./role-switcher"

export function SiteHeader({ sesion, empresa }: { sesion: Sesion | null; empresa: Empresa }) {
  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <MarcaEmpresa empresa={empresa} />
          <span className="flex flex-col leading-tight">
            <span className="font-heading text-base font-bold tracking-tight">{empresa.nombre}</span>
            <span className="hidden text-xs text-primary-foreground/70 sm:block">una solicitud, un hilo</span>
          </span>
        </Link>

        {sesion && <NavLinks />}

        <div className="flex flex-wrap items-center gap-3">
          {sesion ? (
            <>
              <RoleSwitcher rol={sesion.rol} />
              <div className="flex items-center gap-2 border-l border-primary-foreground/20 pl-3 text-xs">
                <span className="flex flex-col leading-tight">
                  <span className="max-w-40 truncate font-medium" title={sesion.operador}>{sesion.operador}</span>
                  <span className="text-primary-foreground/70">
                    <span className="capitalize">{sesion.rol}</span>
                    {sesion.operador !== sesion.correo && " · vista de prueba"} · 2FA
                  </span>
                </span>
                <form action={salir}>
                  <button type="submit" className="flex size-8 items-center justify-center rounded-md text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground">
                    <LogOut className="size-4" aria-hidden="true" />
                    <span className="sr-only">Cerrar sesión</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <Link href="/ingresar" className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground hover:bg-accent/90">
              Ingresar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
