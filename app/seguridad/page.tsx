import type { Metadata } from "next"
import Link from "next/link"
import { PanelRestauracion } from "@/components/seguridad/panel-restauracion"
import { SorteoControles } from "@/components/seguridad/sorteo-controles"
import { TablaAuditoria } from "@/components/tabla-auditoria"
import { CONTROLES } from "@/lib/controles"
import { ACCESO_VIGENTE_HASTA } from "@/lib/integrantes"
import { formatoFecha } from "@/lib/format"
import { estado2fa, listaBlanca, puede, requerirSesion } from "@/lib/sesion"
import { PanelDobleFactor } from "@/components/seguridad/panel-doble-factor"
import { getReferencias, listarAuditoria, listarSnapshots } from "@/lib/store"
import { ultimosFallos } from "@/lib/intentos"
import { TablaIntentos } from "@/components/seguridad/tabla-intentos"

export const metadata: Metadata = { title: "Seguridad y Nube · Carsystem" }
export const dynamic = "force-dynamic"

const MATRIZ = [
  ["Hosting", "Vercel (plan Hobby, gratuito)", "Despliegue desde GitHub, HTTPS y encabezados de seguridad."],
  ["Datos", "Postgres en Neon (persistente) + snapshots JSON en la misma base", "Equivalente al historial de versiones de Google Sheets; sin costo."],
  ["IA", "Vercel AI Gateway → Gemini (desde el servidor)", "Sin llave en el navegador; si falla, borrador de respaldo determinístico."],
  ["Automatización", "Make (opcional) vía variable MAKE_WEBHOOK_URL del servidor", "Nunca se expone en el frontend."],
  ["Reportes", "Power BI ← /api/reporte", "JSON agregado, sin datos personales."],
  ["Acceso", `Lista blanca de correos, vigente hasta ${formatoFecha(ACCESO_VIGENTE_HASTA)}`, "Dueños de cuenta: equipo del reto."],
]

export default async function SeguridadPage() {
  const sesion = await requerirSesion("/seguridad")
  const [auditoria, snapshots, refs] = await Promise.all([listarAuditoria(), listarSnapshots(), getReferencias()])
  const invitados = listaBlanca()
  const dobleFactor = await estado2fa()
  const intentos = puede(sesion.rol, "administrar") ? await ultimosFallos(20) : []

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary md:text-4xl">Seguridad y Nube</h1>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Evidencia auditable de los 8 controles. Cada uno trae cómo está implementado y cómo probarlo sin el equipo presente.
        </p>
      </header>

      <SorteoControles controles={CONTROLES} />

      <section aria-labelledby="titulo-controles" className="flex flex-col gap-4">
        <h2 id="titulo-controles" className="text-xl font-bold text-primary">Los 8 controles</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {CONTROLES.map((c) => (
            <li key={c.n} id={`control-${c.n}`} className="flex scroll-mt-24 flex-col gap-2 rounded-2xl bg-card p-5 ring-1 ring-border">
              <div className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-primary-foreground">{c.n}</span>
                <h3 className="font-bold text-primary">{c.titulo}</h3>
              </div>
              <p className="text-sm leading-relaxed text-foreground">{c.implementacion}</p>
              <p className="text-sm leading-relaxed text-muted-foreground"><b className="font-semibold text-accent">Prueba:</b> {c.prueba}</p>
              <Link href={c.enlace} className="self-start text-sm font-medium text-primary underline underline-offset-4">Ir a verificar</Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="doble-factor" aria-labelledby="titulo-2fa" className="flex scroll-mt-24 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-2fa" className="text-xl font-bold text-primary">Lista blanca y doble factor</h2>
          <p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
            Solo estos correos pueden ingresar y cada uno necesita su código de app autenticadora. Si alguien pierde el teléfono, gerencia reinicia su doble factor y verá un QR nuevo.
          </p>
        </div>
        <PanelDobleFactor
          puedeAdministrar={puede(sesion.rol, "administrar")}
          filas={invitados.map((i) => ({ ...i, activado_en: dobleFactor[i.correo]?.activado_en ?? null }))}
        />
        {puede(sesion.rol, "administrar") && <TablaIntentos filas={intentos} />}
      </section>

      <section id="nube" aria-labelledby="titulo-nube" className="flex scroll-mt-24 flex-col gap-4">
        <h2 id="titulo-nube" className="text-xl font-bold text-primary">Matriz de decisiones de nube</h2>
        <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Componente</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Decisión</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Por qué</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {MATRIZ.map(([k, d, p]) => (
                <tr key={k}>
                  <th scope="row" className="px-4 py-2.5 text-left font-semibold text-primary">{k}</th>
                  <td className="px-4 py-2.5">{d}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{p}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="rounded-2xl bg-card p-5 ring-1 ring-border">
          <summary className="cursor-pointer text-sm font-semibold text-primary">Correos autorizados ({invitados.length})</summary>
          <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
            {invitados.map((i) => (
              <li key={i.correo} className="flex justify-between gap-2 rounded-lg bg-muted px-3 py-1.5">
                <span className="truncate font-mono text-xs">{i.correo}</span>
                <span className="text-xs text-muted-foreground">{i.rol} · {i.grupo}</span>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section id="datos" aria-labelledby="titulo-datos" className="flex scroll-mt-24 flex-col gap-2 rounded-2xl bg-secondary p-5">
        <h2 id="titulo-datos" className="text-lg font-bold text-primary">Origen de los datos</h2>
        <p className="text-sm leading-relaxed text-foreground">
          {refs.length} referencias oficiales cargadas desde los CSV del expediente del caso (catálogo, COT-01, INT-01). Clientes ficticios con correos del equipo. Ningún dato real de terceros.
        </p>
      </section>

      <section id="restauracion" aria-labelledby="titulo-restauracion" className="flex scroll-mt-24 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-restauracion" className="text-xl font-bold text-primary">Respaldo y restauración</h2>
          <p className="text-sm text-muted-foreground">«Muestre cómo restauraría la hoja si alguien borra datos».</p>
        </div>
        <ol className="flex flex-col gap-2 text-sm leading-relaxed">
          {[
            "Antes de cualquier operación riesgosa se toma un snapshot (automático o con el botón).",
            "Si alguien borra datos, gerencia elige el snapshot y pulsa «Restaurar». Toma milisegundos.",
            "Para recuperar tras un reinicio del servidor, se importa el último respaldo JSON descargado; se valida que traiga las 12 referencias del caso.",
            "Equivalente en Google Sheets: Archivo → Historial de versiones → Ver historial → Restaurar esta versión.",
          ].map((paso, i) => (
            <li key={paso} className="flex gap-3">
              <span className="font-heading font-bold text-accent">{i + 1}.</span>
              <span>{paso}</span>
            </li>
          ))}
        </ol>
        <PanelRestauracion snapshots={snapshots} puedeRestaurar={puede(sesion.rol, "administrar")} />
      </section>

      <section id="auditoria" aria-labelledby="titulo-aud" className="flex scroll-mt-24 flex-col gap-3">
        <h2 id="titulo-aud" className="text-xl font-bold text-primary">Historial / Auditoría</h2>
        <TablaAuditoria eventos={auditoria} limite={60} />
      </section>
    </div>
  )
}
