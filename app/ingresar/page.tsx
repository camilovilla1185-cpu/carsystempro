import type { Metadata } from "next"
import { FormIngreso } from "@/components/ingresar/form-ingreso"
import { MarcaEmpresa } from "@/components/marca-empresa"
import { ACCESO_VIGENTE_HASTA } from "@/lib/integrantes"
import { formatoFecha } from "@/lib/format"
import { getSesion } from "@/lib/sesion"
import { getEmpresa } from "@/lib/store"

export const metadata: Metadata = { title: "Ingresar · Carsystem" }
export const dynamic = "force-dynamic"

export default async function IngresarPage({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const [{ siguiente }, sesion, empresa] = await Promise.all([searchParams, getSesion(), getEmpresa()])

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <MarcaEmpresa empresa={empresa} className="size-14" />
        <h1 className="text-balance text-3xl font-extrabold tracking-tight text-primary">Ingresa a {empresa.nombre}</h1>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Acceso solo para correos invitados (equipo y jurado), vigente hasta el {formatoFecha(ACCESO_VIGENTE_HASTA)}.
        </p>
        {sesion && (
          <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-primary">
            Ya tienes sesión como <b>{sesion.correo}</b> ({sesion.rol}).
          </p>
        )}
      </div>
      <FormIngreso siguiente={siguiente} />
    </div>
  )
}
