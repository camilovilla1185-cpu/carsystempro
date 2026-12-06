import "server-only"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { historialSeed, referenciasSeed } from "./seed"
import type { Cotizacion, Estado, EventoAuditoria, Referencia } from "./types"

// Capa de datos. Usa Supabase si hay variables de entorno; si no, un store en memoria
// (solo para demo: se reinicia con el servidor y no se comparte entre instancias en Vercel).

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
export const backend: "supabase" | "memoria" = url && key ? "supabase" : "memoria"

type Mem = { referencias: Referencia[]; cotizaciones: Cotizacion[]; auditoria: EventoAuditoria[] }

// globalThis evita que el hot reload de desarrollo borre el store en cada cambio.
const g = globalThis as unknown as { __carsystemMem?: Mem; __carsystemSb?: SupabaseClient }

function mem(): Mem {
  g.__carsystemMem ??= {
    referencias: structuredClone(referenciasSeed),
    cotizaciones: historialSeed(),
    auditoria: [],
  }
  return g.__carsystemMem
}

function sb(): SupabaseClient {
  g.__carsystemSb ??= createClient(url!, key!, { auth: { persistSession: false } })
  return g.__carsystemSb
}

function fallar(contexto: string, error: { message: string } | null): never {
  throw new Error(`[${contexto}] ${error?.message ?? "error desconocido"}`)
}

export async function getReferencias(): Promise<Referencia[]> {
  if (backend === "memoria") return mem().referencias
  const { data, error } = await sb().from("referencias").select("*").order("id")
  if (error) fallar("referencias", error)
  return data as Referencia[]
}

export async function getReferencia(id: string): Promise<Referencia | null> {
  if (backend === "memoria") return mem().referencias.find((r) => r.id === id) ?? null
  const { data, error } = await sb().from("referencias").select("*").eq("id", id).maybeSingle()
  if (error) fallar("referencia", error)
  return data as Referencia | null
}

/** Descuenta una unidad solo si hay existencias. Devuelve true si descontó. */
export async function descontarExistencia(id: string): Promise<boolean> {
  if (backend === "memoria") {
    const ref = mem().referencias.find((r) => r.id === id)
    if (!ref || ref.existencias <= 0) return false
    ref.existencias -= 1
    return true
  }
  const ref = await getReferencia(id)
  if (!ref || ref.existencias <= 0) return false
  // Condición optimista: solo actualiza si nadie cambió las existencias entre lectura y escritura.
  const { data, error } = await sb()
    .from("referencias")
    .update({ existencias: ref.existencias - 1 })
    .eq("id", id)
    .eq("existencias", ref.existencias)
    .select("id")
  if (error) fallar("descontar", error)
  return (data?.length ?? 0) > 0
}

export async function crearCotizacion(
  cot: Omit<Cotizacion, "id" | "motivo" | "borrador_ia" | "cerrada_en" | "usuario">,
): Promise<Cotizacion> {
  const row: Cotizacion = { ...cot, id: crypto.randomUUID(), motivo: null, borrador_ia: null, cerrada_en: null, usuario: null }
  if (backend === "memoria") {
    mem().cotizaciones.push(row)
    return row
  }
  const { data, error } = await sb().from("cotizaciones").insert(row).select().single()
  if (error) fallar("crear cotización", error)
  return data as Cotizacion
}

/**
 * Actualiza una cotización solo si su estado actual es uno de `desde`.
 * Así no se puede confirmar ni cerrar dos veces el mismo hilo.
 */
export async function transicionar(
  id: string,
  desde: Estado[],
  cambios: Partial<Cotizacion>,
): Promise<Cotizacion | null> {
  if (backend === "memoria") {
    const row = mem().cotizaciones.find((c) => c.id === id)
    if (!row || !desde.includes(row.estado)) return null
    Object.assign(row, cambios)
    return row
  }
  const { data, error } = await sb().from("cotizaciones").update(cambios).eq("id", id).in("estado", desde).select()
  if (error) fallar("actualizar cotización", error)
  return (data?.[0] as Cotizacion) ?? null
}

export async function getCotizacion(id: string): Promise<Cotizacion | null> {
  if (backend === "memoria") return mem().cotizaciones.find((c) => c.id === id) ?? null
  const { data, error } = await sb().from("cotizaciones").select("*").eq("id", id).maybeSingle()
  if (error) fallar("cotización", error)
  return data as Cotizacion | null
}

export async function listarCotizaciones(): Promise<Cotizacion[]> {
  if (backend === "memoria") {
    return [...mem().cotizaciones].sort((a, b) => b.creada_en.localeCompare(a.creada_en))
  }
  const { data, error } = await sb().from("cotizaciones").select("*").order("creada_en", { ascending: false })
  if (error) fallar("cotizaciones", error)
  return data as Cotizacion[]
}

export async function registrar(evento: Omit<EventoAuditoria, "id" | "en">) {
  const row: EventoAuditoria = { ...evento, id: crypto.randomUUID(), en: new Date().toISOString() }
  if (backend === "memoria") {
    mem().auditoria.push(row)
    return
  }
  const { error } = await sb().from("auditoria").insert(row)
  if (error) fallar("auditoría", error)
}

export async function listarAuditoria(): Promise<EventoAuditoria[]> {
  if (backend === "memoria") return mem().auditoria
  const { data, error } = await sb().from("auditoria").select("*").order("en")
  if (error) fallar("auditoría", error)
  return data as EventoAuditoria[]
}
