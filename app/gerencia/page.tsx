import type { Metadata } from "next"
import { AccesoRestringido } from "@/components/acceso-restringido"
import { ActualizarButton } from "@/components/gerencia/actualizar-button"
import { FormEmpresa } from "@/components/gerencia/form-empresa"
import { KpiCard } from "@/components/gerencia/kpi-card"
import { TablaAuditoria } from "@/components/tabla-auditoria"
import { TablaTarifas } from "@/components/tabla-tarifas"
import { formatoFecha } from "@/lib/format"
import { reporte } from "@/lib/reporte"
import { puede, requerirSesion } from "@/lib/sesion"
import { getEmpresa, getReferencias, listarAuditoria, listarCotizaciones } from "@/lib/store"
import { makeConfigurado } from "@/lib/make"
import { PanelOperacion } from "@/components/gerencia/panel-operacion"
import { PanelUrgencia } from "@/components/gerencia/panel-urgencia"

export const metadata: Metadata = { title: "Tablero de gerencia · Carsystem" }
export const dynamic = "force-dynamic"

export default async function GerenciaPage() {
  const sesion = await requerirSesion("/gerencia")
  if (!puede(sesion.rol, "administrar")) return <AccesoRestringido rolesPermitidos="gerencia" rolActual={sesion.rol} />

  const [r, refs, empresa, auditoria, cots] = await Promise.all([reporte(), getReferencias(), getEmpresa(), listarAuditoria(), listarCotizaciones()])
  const t = r.actual.totales

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-primary md:text-4xl">Tablero de gerencia</h1>
          <p className="text-sm text-muted-foreground">
            Actualizado {formatoFecha(r.generadoEn)} · Línea base: {r.lineaBase.fuente}
          </p>
        </div>
        <ActualizarButton />
      </header>

      <section aria-label="Indicadores" className="grid gap-4 md:grid-cols-2">
        <KpiCard
          titulo="Mediana de respuesta"
          unidad="h"
          actual={r.actual.medianaRespuestaHoras}
          base={r.lineaBase.medianaRespuestaHoras}
          meta={r.metas.medianaRespuestaHoras}
          menorEsMejor
          nota={r.actual.medianaRespuestaAsesorHoras !== null ? `Solo hilos sin stock (asesor): ${r.actual.medianaRespuestaAsesorHoras} h` : "Aún no hay respuestas del asesor."}
        />
        <KpiCard
          titulo="Tasa de cierre"
          unidad="%"
          actual={r.actual.tasaCierrePct}
          base={r.lineaBase.tasaCierrePct}
          meta={r.metas.tasaCierrePct}
          nota={`${t.ganadas} ganadas de ${t.ganadas + t.perdidas} cerradas`}
        />
      </section>

      <section aria-label="Volumen" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Creadas", t.creadas],
          ["Respondidas", t.respondidas],
          ["Pendientes", t.pendientes],
          ["Ref. con stock", r.actual.referenciasConStock],
        ].map(([label, valor]) => (
          <div key={label} className="flex flex-col gap-1 rounded-xl bg-card p-4 ring-1 ring-border">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="font-heading text-2xl font-bold text-primary">{valor}</span>
          </div>
        ))}
      </section>

      <PanelUrgencia urgencia={r.actual.urgenciaAbiertas} medianaAltaHoras={r.actual.medianaRespuestaAltaHoras} />

      <PanelOperacion cotizaciones={cots} referencias={refs} makeActivo={makeConfigurado()} />

      <FormEmpresa empresa={empresa} />

      <TablaTarifas referencias={refs} editable />

      <section aria-labelledby="titulo-auditoria" className="flex flex-col gap-3">
        <h2 id="titulo-auditoria" className="text-xl font-bold text-primary">Historial / Auditoría</h2>
        <TablaAuditoria eventos={auditoria} />
      </section>

      <p className="text-sm leading-relaxed text-muted-foreground">
        Power BI: <span className="font-medium text-foreground">Obtener datos → Web →</span>{" "}
        <a href="/api/reporte" className="font-mono text-primary underline underline-offset-4">/api/reporte</a>
      </p>
    </div>
  )
}
