import type { Metadata } from "next"
import { BotonBaja } from "@/components/cliente/boton-baja"

export const metadata: Metadata = { title: "Darse de baja · Carsystem", robots: { index: false } }

export default async function BajaPage({ searchParams }: { searchParams: Promise<{ id?: string; t?: string }> }) {
  const { id = "", t = "" } = await searchParams
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 rounded-2xl bg-card p-8 text-center shadow-sm ring-1 ring-border">
      <h1 className="text-2xl font-bold text-primary">Darse de baja del seguimiento</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Dejarás de recibir mensajes de seguimiento comercial sobre la cotización #{id.slice(0, 8)}. El enlace está firmado: solo funciona para este hilo.
      </p>
      <BotonBaja id={id} token={t} />
    </div>
  )
}
