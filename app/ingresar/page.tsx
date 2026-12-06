import type { Metadata } from "next"
import QRCode from "qrcode"
import { FormIngreso } from "@/components/ingresar/form-ingreso"
import { FormCodigo } from "@/components/ingresar/form-codigo"
import { MarcaEmpresa } from "@/components/marca-empresa"
import { ACCESO_VIGENTE_HASTA } from "@/lib/integrantes"
import { formatoFecha } from "@/lib/format"
import { getPendiente, getSesion, secretoTotp, tiene2fa } from "@/lib/sesion"
import { getEmpresa } from "@/lib/store"
import { base32, uriOtpauth } from "@/lib/totp"

export const metadata: Metadata = { title: "Ingresar · Carsystem" }
export const dynamic = "force-dynamic"

export default async function IngresarPage({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const [{ siguiente }, sesion, pendiente, empresa] = await Promise.all([searchParams, getSesion(), getPendiente(), getEmpresa()])

  // El QR solo se muestra mientras el doble factor no esté activado para ese correo.
  let inscripcion: { qr: string; clave: string } | null = null
  if (pendiente && !(await tiene2fa(pendiente.correo))) {
    const s = secretoTotp(pendiente.correo)
    inscripcion = {
      qr: await QRCode.toDataURL(uriOtpauth(empresa.nombre, pendiente.correo, s), { margin: 1, width: 220 }),
      clave: base32(s).replace(/(.{4})/g, "$1 ").trim(),
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <MarcaEmpresa empresa={empresa} className="size-14" />
        <h1 className="text-balance text-3xl font-extrabold tracking-tight text-primary">Ingresa a {empresa.nombre}</h1>
        <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
          Correo invitado + código de tu app autenticadora. Acceso vigente hasta el {formatoFecha(ACCESO_VIGENTE_HASTA)}.
        </p>
        {sesion && !pendiente && (
          <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-primary">
            Ya tienes sesión como <b>{sesion.correo}</b> ({sesion.rol}).
          </p>
        )}
      </div>

      <ol aria-label="Pasos de ingreso" className="flex items-center gap-2 text-xs font-medium">
        <Paso n={1} texto="Correo invitado" activo={!pendiente} hecho={!!pendiente} />
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        <Paso n={2} texto={inscripcion ? "Activar doble factor" : "Código 2FA"} activo={!!pendiente} hecho={false} />
      </ol>

      {pendiente ? <FormCodigo correo={pendiente.correo} siguiente={siguiente} inscripcion={inscripcion} /> : <FormIngreso />}
    </div>
  )
}

function Paso({ n, texto, activo, hecho }: { n: number; texto: string; activo: boolean; hecho: boolean }) {
  return (
    <li aria-current={activo ? "step" : undefined} className="flex items-center gap-2">
      <span
        className={
          activo
            ? "flex size-6 items-center justify-center rounded-full bg-accent text-accent-foreground"
            : hecho
              ? "flex size-6 items-center justify-center rounded-full bg-success text-success-foreground"
              : "flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground"
        }
      >
        {n}
      </span>
      <span className={activo ? "text-primary" : "text-muted-foreground"}>{texto}</span>
    </li>
  )
}
