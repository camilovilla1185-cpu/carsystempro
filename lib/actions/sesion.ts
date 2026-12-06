"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { registrar } from "../store"
import { abrirSesion, accesoVigente, buscarInvitado, cerrarSesion, getSesion, listaBlanca } from "../sesion"
import { PATRON_CORREO } from "../validacion"
import { ROLES, type Resultado, type Rol } from "../types"

// Límite simple de intentos por IP para frenar fuerza bruta sobre la lista blanca.
const g = globalThis as unknown as { __carsystemIntentos?: Map<string, number[]> }
const VENTANA_MS = 5 * 60_000
const MAX_INTENTOS = 10

async function excedeIntentos() {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  g.__carsystemIntentos ??= new Map()
  const ahora = Date.now()
  const recientes = (g.__carsystemIntentos.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS)
  recientes.push(ahora)
  g.__carsystemIntentos.set(ip, recientes)
  return recientes.length > MAX_INTENTOS
}

function destinoSeguro(siguiente: string | undefined) {
  // Solo rutas internas: evita redirecciones abiertas a otros dominios.
  return siguiente && siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/"
}

export async function ingresar(correoCrudo: string, siguiente?: string): Promise<Resultado<null>> {
  const correo = String(correoCrudo ?? "").trim().toLowerCase().slice(0, 120)
  if (!PATRON_CORREO.test(correo)) return { ok: false, error: "Escribe un correo válido." }
  if (await excedeIntentos()) return { ok: false, error: "Demasiados intentos. Espera unos minutos." }

  const invitado = buscarInvitado(correo)
  if (!invitado || !accesoVigente()) {
    await registrar({ usuario_correo: correo, rol: "anonimo", entidad: "sesion", entidad_id: null, accion: "acceso denegado", valor_anterior: null, valor_nuevo: "correo no invitado" })
    return { ok: false, error: "Acceso denegado: correo no invitado." }
  }

  await abrirSesion(invitado.correo)
  await registrar({ usuario_correo: invitado.correo, rol: invitado.rol, entidad: "sesion", entidad_id: null, accion: "inicio de sesión", valor_anterior: null, valor_nuevo: invitado.rol })
  redirect(destinoSeguro(siguiente))
}

/** Acceso rápido para el jurado: entra con el usuario de prueba del rol elegido (que está en la lista blanca). */
export async function ingresarComoPrueba(rol: Rol, siguiente?: string) {
  if (!ROLES.includes(rol)) return
  const usuario = listaBlanca().find((i) => i.grupo === "prueba" && i.rol === rol)
  if (!usuario) return
  const previa = await getSesion()
  await abrirSesion(usuario.correo)
  await registrar({ usuario_correo: usuario.correo, rol, entidad: "sesion", entidad_id: null, accion: "cambio a usuario de prueba", valor_anterior: previa?.correo ?? null, valor_nuevo: usuario.correo })
  redirect(destinoSeguro(siguiente))
}

export async function salir() {
  const s = await getSesion()
  await cerrarSesion()
  if (s) await registrar({ usuario_correo: s.correo, rol: s.rol, entidad: "sesion", entidad_id: null, accion: "cierre de sesión", valor_anterior: null, valor_nuevo: null })
  redirect("/ingresar")
}
