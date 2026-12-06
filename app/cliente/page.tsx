import type { Metadata } from "next"
import { CatalogoCliente } from "@/components/cliente/catalogo-cliente"
import { getReferencias } from "@/lib/store"
import type { ReferenciaPublica } from "@/lib/types"

export const metadata: Metadata = { title: "Cotizar repuesto · Carsystem" }
export const dynamic = "force-dynamic"

export default async function ClientePage() {
  // Se proyecta a la vista pública en el servidor: el costo nunca viaja al navegador.
  const referencias: ReferenciaPublica[] = (await getReferencias()).map(
    ({ id, nombre, categoria, marca, linea, anio, existencias }) => ({ id, nombre, categoria, marca, linea, anio, existencias }),
  )

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary md:text-4xl">Cotiza tu repuesto</h1>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Filtra por tu carro y elige la pieza. Si está en bodega te damos el precio al instante; si no, un asesor te responde en este mismo hilo.
        </p>
      </header>
      <CatalogoCliente referencias={referencias} />
    </div>
  )
}
