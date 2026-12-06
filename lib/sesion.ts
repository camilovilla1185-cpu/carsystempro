import "server-only"
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ACCESO_VIGENTE_HASTA, INTEGRANTES_BASE, type Integrante } from "./integrantes"
import { ROLES, type Rol, type Sesion } from "./types"

// Control 1: acceso autenticado contra lista blanca. La sesión es una cookie httpOnly
// firmada con HMAC-SHA256; el rol SIEMPRE se vuelve a leer de la lista blanca en el servidor.

export const COOKIE_SESION = "carsystem_sesion"
const DURACION_MS = 8 * 3600_000

const g = globalThis as unknown as { __carsystemSecreto?: Buffer }

/** SESSION_SECRET en Vercel > Settings > Environment Variables. Sin ella, se genera una por proceso. */
function secreto(): Buffer {
  if (process.env.SESSION_SECRET) return Buffer.from(process.env.SESSION_SECRET)
  g.__carsystemSecreto ??= randomBytes(32)
  return g.__carsystemSecreto
}

export function firmar(valor: string) {
  return createHmac("sha256", secreto()).update(valor).digest("base64url")
}

export function firmaValida(valor: string, firma: string) {
  const esperada = Buffer.from(firmar(valor))
  const recibida = Buffer.from(firma)
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida)
}

function invitadosDesdeEntorno(): Integrante[] {
  const crudo = process.env.CARSYSTEM_INVITADOS
  if (!crudo) return []
  return crudo.split(";").flatMap((par) => {
    const [correo, rol, nombre] = par.split(":").map((s) => s?.trim())
    if (!correo || !ROLES.includes(rol as Rol)) return []
    return [{ correo: correo.toLowerCase(), rol: rol as Rol, nombre: nombre || correo, grupo: "equipo" as const }]
  })
}

export function listaBlanca(): Integrante[] {
  const porCorreo = new Map<string, Integrante>()
  for (const i of [...INTEGRANTES_BASE, ...invitadosDesdeEntorno()]) porCorreo.set(i.correo.toLowerCase(), i)
  return [...porCorreo.values()]
}

export function buscarInvitado(correo: string) {
  return listaBlanca().find((i) => i.correo === correo.trim().toLowerCase()) ?? null
}

export function accesoVigente() {
  return Date.now() <= Date.parse(ACCESO_VIGENTE_HASTA)
}

export async function abrirSesion(correo: string) {
  const payload = Buffer.from(JSON.stringify({ c: correo.toLowerCase(), exp: Date.now() + DURACION_MS })).toString("base64url")
  ;(await cookies()).set(COOKIE_SESION, `${payload}.${firmar(payload)}`, {
    httpOnly: true,
    // "none" + secure: la vista previa de v0 se muestra en un iframe de otro dominio.
    sameSite: "none",
    secure: true,
    path: "/",
    maxAge: DURACION_MS / 1000,
  })
}

export async function cerrarSesion() {
  ;(await cookies()).delete(COOKIE_SESION)
}

export async function getSesion(): Promise<Sesion | null> {
  const valor = (await cookies()).get(COOKIE_SESION)?.value
  if (!valor) return null
  const [payload, firma] = valor.split(".")
  if (!payload || !firma || !firmaValida(payload, firma)) return null
  try {
    const { c, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { c: string; exp: number }
    if (typeof exp !== "number" || Date.now() > exp) return null
    const invitado = buscarInvitado(c)
    if (!invitado || !accesoVigente()) return null
    return { correo: invitado.correo, nombre: invitado.nombre, rol: invitado.rol }
  } catch {
    return null
  }
}

/** Para páginas: si no hay sesión, envía a /ingresar y vuelve después. */
export async function requerirSesion(ruta: string): Promise<Sesion> {
  const s = await getSesion()
  if (!s) redirect(`/ingresar?siguiente=${encodeURIComponent(ruta)}`)
  return s
}

// ---------- Control 2: permisos por rol (se aplican en el servidor, no solo en la UI) ----------

const PERMISOS = {
  cotizar: ["cliente", "asesor", "gerencia"],
  atenderHilos: ["asesor", "gerencia"],
  verTarifas: ["asesor", "gerencia"],
  editarTarifas: ["gerencia"],
  administrar: ["gerencia"],
} as const satisfies Record<string, readonly Rol[]>

export type Permiso = keyof typeof PERMISOS

export function puede(rol: Rol | undefined, permiso: Permiso) {
  return !!rol && (PERMISOS[permiso] as readonly Rol[]).includes(rol)
}

/** Para acciones: devuelve la sesión si tiene el permiso, o un mensaje de error. */
export async function autorizar(permiso: Permiso): Promise<{ sesion: Sesion } | { error: string }> {
  const sesion = await getSesion()
  if (!sesion) return { error: "Tu sesión expiró. Vuelve a ingresar." }
  if (!puede(sesion.rol, permiso)) return { error: `Tu rol (${sesion.rol}) no tiene permiso para esta acción.` }
  return { sesion }
}
