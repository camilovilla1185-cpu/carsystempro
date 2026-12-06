import "server-only"
import { historialSeed, referenciasSeed } from "./seed"
import type { Cotizacion, Empresa, Estado, EventoAuditoria, Referencia } from "./types"

// Capa de datos única. Store en memoria del servidor (plan gratuito, sin base de datos):
// se reinicia con el servidor, por eso existen snapshots y respaldo JSON (control 7).
// Para producción, reemplazar estas funciones por Supabase/Neon/Google Sheets sin tocar las pantallas.

export const backend = "memoria" as const

export type DatosCaso = { referencias: Referencia[]; cotizaciones: Cotizacion[]; empresa: Empresa }
export type Snapshot = { id: string; nombre: string; creado_en: string; datos: DatosCaso }

type Mem = {
  datos: DatosCaso
  /** Append-only: restaurar datos nunca borra la auditoría. */
  auditoria: EventoAuditoria[]
  snapshots: Snapshot[]
}

const EMPRESA_INICIAL: Empresa = { nombre: "Carsystem", logo: null }

function datosIniciales(): DatosCaso {
  return { referencias: structuredClone(referenciasSeed), cotizaciones: historialSeed(), empresa: structuredClone(EMPRESA_INICIAL) }
}

// globalThis evita que el hot reload de desarrollo borre el store en cada cambio.
const g = globalThis as unknown as { __carsystemMem2?: Mem }

function mem(): Mem {
  if (!g.__carsystemMem2) {
    const datos = datosIniciales()
    g.__carsystemMem2 = {
      datos,
      auditoria: [],
      snapshots: [{ id: "inicial", nombre: "Snapshot inicial (expediente del caso)", creado_en: new Date().toISOString(), datos: structuredClone(datos) }],
    }
  }
  return g.__carsystemMem2
}

// ---------- Referencias ----------

export async function getReferencias(): Promise<Referencia[]> {
  return mem().datos.referencias
}

export async function getReferencia(id: string): Promise<Referencia | null> {
  return mem().datos.referencias.find((r) => r.id === id) ?? null
}

export async function actualizarReferencia(id: string, cambios: Partial<Pick<Referencia, "precio_lista" | "margen_minimo_pct">>) {
  const ref = mem().datos.referencias.find((r) => r.id === id)
  if (!ref) return null
  const anterior = { ...ref }
  Object.assign(ref, cambios)
  return { anterior, actual: ref }
}

/** Descuenta una unidad solo si hay existencias. Devuelve true si descontó. */
export async function descontarExistencia(id: string): Promise<boolean> {
  const ref = mem().datos.referencias.find((r) => r.id === id)
  if (!ref || ref.existencias <= 0) return false
  ref.existencias -= 1
  return true
}

// ---------- Cotizaciones ----------

export async function crearCotizacion(cot: Omit<Cotizacion, "id">): Promise<Cotizacion> {
  const row: Cotizacion = { ...cot, id: crypto.randomUUID() }
  mem().datos.cotizaciones.push(row)
  return row
}

/**
 * Actualiza una cotización solo si su estado actual es uno de `desde`.
 * Así no se puede confirmar ni cerrar dos veces el mismo hilo.
 */
export async function transicionar(id: string, desde: Estado[], cambios: Partial<Cotizacion>): Promise<Cotizacion | null> {
  const row = mem().datos.cotizaciones.find((c) => c.id === id)
  if (!row || !desde.includes(row.estado)) return null
  Object.assign(row, cambios)
  return row
}

export async function getCotizacion(id: string): Promise<Cotizacion | null> {
  return mem().datos.cotizaciones.find((c) => c.id === id) ?? null
}

export async function listarCotizaciones(): Promise<Cotizacion[]> {
  return [...mem().datos.cotizaciones].sort((a, b) => b.creada_en.localeCompare(a.creada_en))
}

export async function listarCotizacionesDe(correo: string): Promise<Cotizacion[]> {
  const c = correo.toLowerCase()
  return (await listarCotizaciones()).filter((x) => x.cliente_correo.toLowerCase() === c)
}

// ---------- Empresa ----------

export async function getEmpresa(): Promise<Empresa> {
  return mem().datos.empresa
}

export async function setEmpresa(cambios: Partial<Empresa>) {
  const anterior = { ...mem().datos.empresa }
  Object.assign(mem().datos.empresa, cambios)
  return anterior
}

// ---------- Auditoría (control 6) ----------

export async function registrar(evento: Omit<EventoAuditoria, "id" | "fecha_hora">) {
  const recortar = (v: string | null) => (v && v.length > 240 ? `${v.slice(0, 240)}…` : v)
  mem().auditoria.push({
    ...evento,
    valor_anterior: recortar(evento.valor_anterior),
    valor_nuevo: recortar(evento.valor_nuevo),
    id: crypto.randomUUID(),
    fecha_hora: new Date().toISOString(),
  })
}

export async function listarAuditoria(): Promise<EventoAuditoria[]> {
  return mem().auditoria
}

// ---------- Respaldo y restauración (control 7) ----------

export async function exportarDatos(): Promise<DatosCaso> {
  return structuredClone(mem().datos)
}

export async function listarSnapshots() {
  return mem().snapshots.map(({ id, nombre, creado_en, datos }) => ({
    id,
    nombre,
    creado_en,
    cotizaciones: datos.cotizaciones.length,
    referencias: datos.referencias.length,
  }))
}

export async function tomarSnapshot(nombre: string) {
  const s: Snapshot = { id: crypto.randomUUID(), nombre, creado_en: new Date().toISOString(), datos: structuredClone(mem().datos) }
  mem().snapshots.push(s)
  // Se conservan el inicial y los 5 más recientes.
  if (mem().snapshots.length > 6) mem().snapshots.splice(1, mem().snapshots.length - 6)
  return s
}

export async function restaurarSnapshot(id: string) {
  const s = mem().snapshots.find((x) => x.id === id)
  if (!s) return null
  mem().datos = structuredClone(s.datos)
  return s
}

export async function restaurarDatos(datos: DatosCaso) {
  mem().datos = structuredClone(datos)
}

/** Simulación de incidente: alguien borra todas las cotizaciones. */
export async function borrarCotizaciones() {
  const n = mem().datos.cotizaciones.length
  mem().datos.cotizaciones = []
  return n
}
