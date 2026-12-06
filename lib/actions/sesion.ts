"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { registrar } from "../store"
import {
  abrirPendiente,
  abrirSesion,
  accesoVigente,
  autorizar,
  buscarInvitado,
  cerrarSesion,
  consumirPaso,
  getPendiente,
  getSesion,
  listaBlanca,
  reiniciar2fa,
  secretoTotp,
  tiene2fa,
} from "../sesion"
import { verificarTotp } from "../totp"
import { bloqueado, limpiarFallos, registrarFallo } from "../intentos"
import { PATRON_CORREO } from "../validacion"
import { ROLES, type Resultado, type Rol } from "../types"

// Límite de intentos fallidos guardado en Neon: por IP para el correo y por correo para el código.
const MAX_FALLOS_CORREO = 10
const MAX_FALLOS_CODIGO = 5

async function ip() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
}

function destinoSeguro(siguiente: string | undefined) {
  // Solo rutas internas: evita redirecciones abiertas a otros dominios.
  return siguiente && siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/"
}

/** Paso 1: correo invitado. No da acceso; solo habilita el paso del código por 5 minutos. */
export async function ingresar(correoCrudo: string): Promise<Resultado<null>> {
  const correo = String(correoCrudo ?? "").trim().toLowerCase().slice(0, 120)
  const claveIp = `ip:${await ip()}`
  if (await bloqueado(claveIp, MAX_FALLOS_CORREO)) return { ok: false, error: "Demasiados intentos fallidos. Espera 10 minutos." }
  if (!PATRON_CORREO.test(correo)) {
    await registrarFallo(claveIp, "correo", "formato inválido")
    return { ok: false, error: "Escribe un correo válido." }
  }

  const invitado = buscarInvitado(correo)
  if (!invitado || invitado.grupo === "rol" || !accesoVigente()) {
    await registrarFallo(claveIp, "correo", invitado ? "cuenta interna" : "correo no invitado")
    await registrar({ usuario_correo: correo, rol: "anonimo", entidad: "sesion", entidad_id: null, accion: "acceso denegado", valor_anterior: null, valor_nuevo: invitado ? "cuenta interna sin ingreso directo" : "correo no invitado" })
    return { ok: false, error: invitado ? "Esta cuenta solo se usa desde «Ver como»." : "Acceso denegado: correo no invitado." }
  }

  await abrirPendiente(invitado.correo)
  return { ok: true, data: null }
}

/** Paso 2: código de 6 dígitos. Si es la primera vez, el mismo código activa el doble factor. */
export async function verificarCodigo(codigoCrudo: string, siguiente?: string): Promise<Resultado<null>> {
  const pendiente = await getPendiente()
  if (!pendiente) return { ok: false, error: "El paso del código expiró. Vuelve a escribir tu correo." }

  const codigo = String(codigoCrudo ?? "").replace(/\s/g, "")
  const clave2fa = `2fa:${pendiente.correo}`
  if (await bloqueado(clave2fa, MAX_FALLOS_CODIGO)) {
    await registrar({ usuario_correo: pendiente.correo, rol: pendiente.rol, entidad: "sesion", entidad_id: null, accion: "doble factor bloqueado", valor_anterior: null, valor_nuevo: "más de 5 códigos fallidos en 10 min" })
    return { ok: false, error: "Demasiados códigos incorrectos. Espera 10 minutos." }
  }

  const primeraVez = !(await tiene2fa(pendiente.correo))
  const paso = verificarTotp(secretoTotp(pendiente.correo), codigo)
  if (paso === null || !(await consumirPaso(pendiente.correo, paso))) {
    await registrarFallo(clave2fa, "codigo", paso === null ? "código incorrecto" : "código reutilizado")
    await registrar({ usuario_correo: pendiente.correo, rol: pendiente.rol, entidad: "sesion", entidad_id: null, accion: "código 2FA rechazado", valor_anterior: null, valor_nuevo: paso === null ? "código incorrecto" : "código reutilizado" })
    return { ok: false, error: paso === null ? "Código incorrecto. Revisa la hora de tu teléfono y usa el código actual." : "Ese código ya se usó. Espera el siguiente." }
  }

  await limpiarFallos(clave2fa)
  await abrirSesion(pendiente.correo, pendiente.correo)
  if (primeraVez) {
    await registrar({ usuario_correo: pendiente.correo, rol: pendiente.rol, entidad: "sesion", entidad_id: null, accion: "doble factor activado", valor_anterior: null, valor_nuevo: "TOTP" })
  }
  await registrar({ usuario_correo: pendiente.correo, rol: pendiente.rol, entidad: "sesion", entidad_id: null, accion: "inicio de sesión (2FA)", valor_anterior: null, valor_nuevo: pendiente.rol })
  redirect(destinoSeguro(siguiente))
}

export async function cancelarIngreso() {
  await cerrarSesion()
  redirect("/ingresar")
}

/** "Ver como": cambia a una vista de rol sin perder quién es el operador real. Exige sesión verificada. */
export async function ingresarComoPrueba(rol: Rol, siguiente?: string) {
  if (!ROLES.includes(rol)) return
  const previa = await getSesion()
  if (!previa) redirect("/ingresar")
  const operador = buscarInvitado(previa.operador)
  // Volver al rol propio usa la cuenta real; otro rol usa la cuenta interna de ese rol.
  const destino = operador && operador.rol === rol ? operador : listaBlanca().find((i) => i.grupo === "rol" && i.rol === rol)
  if (!destino) return
  await abrirSesion(destino.correo, previa.operador)
  await registrar({ usuario_correo: previa.operador, rol, entidad: "sesion", entidad_id: null, accion: "ver como", valor_anterior: previa.correo, valor_nuevo: destino.correo })
  redirect(destinoSeguro(siguiente))
}

export async function salir() {
  const s = await getSesion()
  await cerrarSesion()
  if (s) await registrar({ usuario_correo: s.operador, rol: s.rol, entidad: "sesion", entidad_id: null, accion: "cierre de sesión", valor_anterior: null, valor_nuevo: null })
  redirect("/ingresar")
}

/** Gerencia: si alguien perdió el teléfono, su doble factor se vuelve a activar en el próximo ingreso. */
export async function reiniciarDobleFactor(correoCrudo: string): Promise<Resultado<null>> {
  const a = await autorizar("administrar")
  if ("error" in a) return { ok: false, error: a.error }
  const invitado = buscarInvitado(String(correoCrudo ?? ""))
  if (!invitado) return { ok: false, error: "Ese correo no está en la lista blanca." }
  if (!(await reiniciar2fa(invitado.correo))) return { ok: false, error: "Ese usuario aún no tiene doble factor activo." }
  await registrar({ usuario_correo: a.sesion.operador, rol: a.sesion.rol, entidad: "sesion", entidad_id: null, accion: "doble factor reiniciado", valor_anterior: invitado.correo, valor_nuevo: null })
  return { ok: true, data: null }
}
