import Link from "next/link"
import { ArrowRight, BarChart3, Headset, Search } from "lucide-react"

const ACCESOS = [
  {
    href: "/cliente",
    icono: Search,
    titulo: "Cliente",
    texto: "Busca la referencia por marca, línea y año. Con stock, el precio y la vigencia llegan al instante.",
  },
  {
    href: "/asesor",
    icono: Headset,
    titulo: "Asesor",
    texto: "Sin stock, la IA redacta un borrador sin precios; tú confirmas el precio y cierras con motivo.",
  },
  {
    href: "/gerencia",
    icono: BarChart3,
    titulo: "Gerencia",
    texto: "Mediana de respuesta y tasa de cierre contra la línea base y la meta, en vivo.",
  },
]

const HILO = ["Solicitud", "Precio", "Cierre"]

export default function Inicio() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-6 md:max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">Repuestos · Medellín</p>
        <h1 className="text-balance text-4xl font-extrabold leading-tight tracking-tight text-primary md:text-6xl">
          El repuesto correcto, a tiempo.
        </h1>
        <p className="text-pretty text-lg leading-relaxed text-muted-foreground">
          Cada solicitud de cotización es un hilo con dueño, registro y respuesta rápida. Recorre las dos ramas con los usuarios de prueba.
        </p>
        <ol aria-label="Etapas de un hilo" className="flex items-center gap-2 text-sm font-medium text-primary">
          {HILO.map((paso, i) => (
            <li key={paso} className="flex items-center gap-2">
              <span className="flex items-center gap-2 rounded-full bg-card px-3 py-1 shadow-sm">
                <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                {paso}
              </span>
              {i < HILO.length - 1 && <span className="h-px w-6 bg-accent/60 md:w-10" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Accesos por rol" className="grid gap-4 md:grid-cols-3">
        {ACCESOS.map(({ href, icono: Icono, titulo, texto }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col gap-4 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border transition-shadow hover:shadow-md hover:ring-accent focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
              <Icono className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-lg font-bold text-primary">{titulo}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{texto}</p>
            </div>
            <span className="mt-auto flex items-center gap-1 text-sm font-semibold text-accent">
              Entrar <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </section>
    </div>
  )
}
