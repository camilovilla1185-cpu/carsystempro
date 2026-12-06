import "server-only"
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { eq, lt } from "drizzle-orm"
import { db } from "./db"
import { dosFactor } from "./db/schema"
import { ACCESO_VIGENTE_HASTA, INTEGRANTES_BASE, type Integrante } from "./integrantes"
import { ROLES, type Rol, type Sesion } from "./types"

// Control 1: acceso autenticado contra lista blanca + doble factor (TOTP).
// Paso 1: correo invitado -> cookie "pendiente" de 5 min (no da acceso a nada).
// Paso 2: código de 6 dígitos de la app autenticadora -> cookie de sesión firmada con HMAC-SHA256.
// El rol SIEMPRE se vuelve a leer de la lista blanca en el servidor.

export const COOKIE_SESION = "carsystem_sesion"
export const COOKIE_PENDIENTE = "carsystem_2fa"
const DURACION_MS = 8 * 3600_000
const PENDIENTE_MS = 5 * 60_000

type Global = {
  __carsystemSecreto?: Buffer
}
const g = globalThis as unknown as Global

/**
 * SESSION_SECRET (Vars) tiene prioridad. Si falta, se deriva de DATABASE_URL, que también es secreta y estable:
 * así los secretos TOTP sobreviven reinicios y no dejan bloqueados a quienes ya activaron el doble factor.
 */
function secreto(): Buffer {
  if (process.env.SESSION_SECRET) return Buffer.from(process.env.SESSION_SECRET)
  if (process.env.DATABASE_URL) {
    // Not cached in globalThis: a random fallback cached before DATABASE_URL existed would otherwise stick forever.
    return createHmac("sha256", process.env.DATABASE_URL).update("carsystem:sesion:v1").digest()
  }
  g.__carsystemSecreto ??= randomBytes(32)
  return g.__carsystemSecreto
}

export function secretoPersistente() {
  return !!(process.env.SESSION_SECRET || process.env.DATABASE_URL)
}

export function firmar(valor: string) {
  return createHmac("sha256", secreto()).update(valor).digest("base64url")
}

export function firmaValida(valor: string, firma: string) {
  const esperada = Buffer.from(firmar(valor))
  const recibida = Buffer.from(firma)
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida)
}

// ---------- Lista blanca ----------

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

// ---------- Doble factor ----------

/** Secreto TOTP por usuario, derivado del secreto del servidor: no se guarda en ningún lado. */
export function secretoTotp(correo: string) {
  return createHmac("sha256", secreto()).update(`totp:${correo.toLowerCase()}`).digest().subarray(0, 20)
}

export async function tiene2fa(correo: string) {
  const filas = await db.select({ c: dosFactor.correo }).from(dosFactor).where(eq(dosFactor.correo, correo.toLowerCase())).limit(1)
  return filas.length > 0
}

export async function estado2fa(): Promise<Record<string, { activado_en: string; ultimoPaso: number }>> {
  const filas = await db.select().from(dosFactor)
  return Object.fromEntries(
    filas.map((f) => [f.correo, { activado_en: (f.activado_en ?? new Date()).toISOString(), ultimoPaso: f.ultimo_paso }]),
  )
}

/** Marca el paso como usado de forma atómica; devuelve false si ese código ya se usó (reutilización). */
export async function consumirPaso(correo: string, paso: number) {
  const filas = await db
    .insert(dosFactor)
    .values({ correo: correo.toLowerCase(), activado_en: new Date(), ultimo_paso: paso })
    .onConflictDoUpdate({
      target: dosFactor.correo,
      set: { ultimo_paso: paso },
      setWhere: lt(dosFactor.ultimo_paso, paso),
    })
    .returning({ c: dosFactor.correo })
  return filas.length > 0
}

export async function reiniciar2fa(correo: string) {
  const filas = await db.delete(dosFactor).where(eq(dosFactor.correo, correo.toLowerCase())).returning({ c: dosFactor.correo })
  return filas.length > 0
}

// ---------- Cookies ----------

const OPCIONES = {
  httpOnly: true,
  // "none" + secure: la vista previa de v0 se muestra en un iframe de otro dominio.
  sameSite: "none" as const,
  secure: true,
  path: "/",
}

function sellar(datos: object) {
  const payload = Buffer.from(JSON.stringify(datos)).toString("base64url")
  return `${payload}.${firmar(payload)}`
}

function abrir<T>(valor: string | undefined): T | null {
  if (!valor) return null
  const [payload, firma] = valor.split(".")
  if (!payload || !firma || !firmaValida(payload, firma)) return null
  try {
    const datos = JSON.parse(Buffer.from(payload, "base64url").toString()) as T & { exp: number }
    if (typeof datos.exp !== "number" || Date.now() > datos.exp) return null
    return datos
  } catch {
    return null
  }
}

export async function abrirPendiente(correo: string) {
  ;(await cookies()).set(COOKIE_PENDIENTE, sellar({ c: correo, exp: Date.now() + PENDIENTE_MS }), { ...OPCIONES, maxAge: PENDIENTE_MS / 1000 })
}

/** Correo que pasó el paso 1 y espera el código. */
export async function getPendiente(): Promise<Integrante | null> {
  const d = abrir<{ c: string }>((await cookies()).get(COOKIE_PENDIENTE)?.value)
  if (!d || !accesoVigente()) return null
  return buscarInvitado(d.c)
}

/** @param operador correo real que verificó el doble factor (se conserva al usar "Ver como"). */
export async function abrirSesion(correo: string, operador: string) {
  const jar = await cookies()
  jar.delete(COOKIE_PENDIENTE)
  jar.set(COOKIE_SESION, sellar({ c: correo.toLowerCase(), o: operador.toLowerCase(), mfa: true, exp: Date.now() + DURACION_MS }), {
    ...OPCIONES,
    maxAge: DURACION_MS / 1000,
  })
}

export async function cerrarSesion() {
  const jar = await cookies()
  jar.delete(COOKIE_SESION)
  jar.delete(COOKIE_PENDIENTE)
}

export async function getSesion(): Promise<Sesion | null> {
  const d = abrir<{ c: string; o?: string; mfa?: boolean }>((await cookies()).get(COOKIE_SESION)?.value)
  if (!d || d.mfa !== true || !d.o || !accesoVigente()) return null
  const invitado = buscarInvitado(d.c)
  const operador = buscarInvitado(d.o)
  // El operador debe seguir invitado y no puede ser una cuenta interna de rol.
  if (!invitado || !operador || operador.grupo === "rol") return null
  return { correo: invitado.correo, nombre: invitado.nombre, rol: invitado.rol, operador: operador.correo }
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
