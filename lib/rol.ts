import "server-only"
import { cookies } from "next/headers"
import { ROLES, type Rol } from "./types"

// Usuario de prueba guardado en cookie httpOnly: el servidor decide el rol,
// no un campo que el navegador manda en el body.
// TODO (control 1): reemplazar por autenticación real antes de producción.

export const COOKIE_ROL = "carsystem_rol"

export async function getRol(): Promise<Rol> {
  const valor = (await cookies()).get(COOKIE_ROL)?.value
  return ROLES.includes(valor as Rol) ? (valor as Rol) : "cliente"
}

export function puedeFijarPrecio(rol: Rol) {
  return rol === "asesor" || rol === "gerencia"
}
