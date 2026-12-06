"use client"

import { useState } from "react"
import Link from "next/link"
import { Shuffle } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Control } from "@/lib/controles"

function sortear(controles: Control[]) {
  const copia = [...controles]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia.slice(0, 2).sort((a, b) => a.n - b.n)
}

export function SorteoControles({ controles }: { controles: Control[] }) {
  const [elegidos, setElegidos] = useState<Control[] | null>(null)

  return (
    <section aria-labelledby="titulo-sorteo" className="flex flex-col gap-4 rounded-2xl bg-primary p-6 text-primary-foreground">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-sorteo" className="text-xl font-bold">Sortear 2 controles como el jurado</h2>
          <p className="text-sm text-primary-foreground/75">Al azar, con su prueba y un enlace directo para verificarlos.</p>
        </div>
        <Button onClick={() => setElegidos(sortear(controles))} className="bg-accent text-accent-foreground hover:bg-accent/90">
          <Shuffle aria-hidden="true" />
          {elegidos ? "Sortear de nuevo" : "Sortear"}
        </Button>
      </div>
      <div aria-live="polite" className="grid gap-3 md:grid-cols-2">
        {elegidos?.map((c) => (
          <div key={c.n} className="flex flex-col gap-2 rounded-xl bg-card p-4 text-card-foreground">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">Control {c.n}</span>
            <h3 className="font-bold text-primary">{c.titulo}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{c.prueba}</p>
            <Link href={c.enlace} className="self-start text-sm font-medium text-primary underline underline-offset-4">Verificar ahora</Link>
          </div>
        ))}
      </div>
    </section>
  )
}
