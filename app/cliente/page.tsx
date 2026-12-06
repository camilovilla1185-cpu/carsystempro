import type { Metadata } from "next"
import { CatalogoCliente } from "@/components/cliente/catalogo-cliente"
import { MisCotizaciones, type CotizacionVisible } from "@/components/cliente/mis-cotizaciones"
import { firmar, requerirSesion } from "@/lib/sesion"
import { getReferencias, listarCotizacionesDe } from "@/lib/store"
import type { ReferenciaPublica } from "@/lib/types"

export const metadata: Metadata = { title: "Cotizar repuesto · Carsystem" }
export const dynamic = "force-dynamic"

export default async function ClientePage() {
  const sesion = await requerirSesion("/cliente")
  const [refs, propias] = await Promise.all([getReferencias(), listarCotizacionesDe(sesion.correo)])

  // Control 2: se proyecta a la vista pública en el servidor; costo, precio de lista y margen nunca viajan al navegador.
  const referencias: ReferenciaPublica[] = refs.map(({ id, nombre, categoria, marca, linea, anio, existencias }) => ({ id, nombre, categoria, marca, linea, anio, existencias }))
  const nombres = new Map(refs.map((r) => [r.id, r.nombre]))

  // Control 8: el cliente solo ve mensajes enviados; el borrador de IA nunca sale del servidor.
  const cotizaciones: CotizacionVisible[] = propias.map((c) => ({
    id: c.id,
    referencia: nombres.get(c.referencia_id) ?? c.referencia_id,
    cantidad: c.cantidad,
    estado: c.estado,
    creada_en: c.creada_en,
    precio: c.estado === "pendiente" ? null : c.precio,
    vigencia_hasta: c.vigencia_hasta,
    mensajes: c.mensajes,
    baja: c.baja,
    autoriza_seguimiento: c.autoriza_seguimiento,
    enlaceBaja: `/baja?id=${encodeURIComponent(c.id)}&t=${firmar(`baja:${c.id}`)}`,
  }))

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary md:text-4xl">Cotiza tu repuesto</h1>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Filtra por tu carro y elige la pieza. Si está en bodega te damos el precio al instante; si no, un asesor te responde en este mismo hilo.
        </p>
      </header>
      <CatalogoCliente
        referencias={referencias}
        contacto={sesion.rol === "cliente" ? { nombre: sesion.nombre, correo: sesion.correo } : { nombre: "", correo: "" }}
      />
      <MisCotizaciones cotizaciones={cotizaciones} correo={sesion.correo} />
    </div>
  )
}
