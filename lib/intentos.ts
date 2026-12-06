import "server-only"
import { and, count, desc, eq, gte, lt } from "drizzle-orm"
import { db } from "./db"
import { intentosFallidos } from "./db/schema"

export const VENTANA_MS = 10 * 60_000
const RETENCION_MS = 7 * 24 * 60 * 60_000

export type TipoIntento = "correo" | "codigo"

/** Cuenta los fallos recientes de una clave (p. ej. "ip:1.2.3.4" o "2fa:correo"). Vive en Neon, así sobrevive reinicios y despliegues. */
export async function fallosRecientes(clave: string) {
  const desde = new Date(Date.now() - VENTANA_MS)
  const [fila] = await db
    .select({ n: count() })
    .from(intentosFallidos)
    .where(and(eq(intentosFallidos.clave, clave), gte(intentosFallidos.creado_en, desde)))
  return fila?.n ?? 0
}

export async function bloqueado(clave: string, max: number) {
  return (await fallosRecientes(clave)) >= max
}

export async function registrarFallo(clave: string, tipo: TipoIntento, motivo: string) {
  await db.insert(intentosFallidos).values({ clave, tipo, motivo })
  // Limpieza barata: los fallos de más de 7 días ya no sirven para el límite.
  await db.delete(intentosFallidos).where(lt(intentosFallidos.creado_en, new Date(Date.now() - RETENCION_MS)))
}

export async function limpiarFallos(clave: string) {
  await db.delete(intentosFallidos).where(eq(intentosFallidos.clave, clave))
}

export async function ultimosFallos(limite = 20) {
  return db
    .select()
    .from(intentosFallidos)
    .orderBy(desc(intentosFallidos.creado_en))
    .limit(limite)
}
