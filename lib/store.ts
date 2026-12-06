import "server-only"
import { and, asc, desc, eq, gt, inArray, ne, notInArray, sql } from "drizzle-orm"
import { db } from "./db"
import * as t from "./db/schema"
import { historialSeed, referenciasSeed } from "./seed"
import type { Canal, Cotizacion, Empresa, Estado, EventoAuditoria, Referencia, TipoCliente } from "./types"

// Capa de datos única sobre Neon Postgres. Las pantallas y acciones solo usan estas funciones.
// Las operaciones de negocio sensibles (descontar stock, cambiar estado) son atómicas en SQL.

export const backend = "neon" as const

export type DatosCaso = { referencias: Referencia[]; cotizaciones: Cotizacion[]; empresa: Empresa }
export type Snapshot = { id: string; nombre: string; creado_en: string; datos: DatosCaso }

const EMPRESA_INICIAL: Empresa = { nombre: "Carsystem", logo: null }
const SNAPSHOTS_RECIENTES = 5

// ---------- Siembra inicial (una sola vez por base de datos) ----------

const g = globalThis as unknown as { __carsystemSiembra?: Promise<void> }

async function sembrar() {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.referencias)
  if (n > 0) return
  const datos: DatosCaso = { referencias: referenciasSeed, cotizaciones: historialSeed(), empresa: EMPRESA_INICIAL }
  await db.transaction(async (tx) => {
    await tx.insert(t.referencias).values(datos.referencias.map(filaReferencia)).onConflictDoNothing()
    await tx.insert(t.cotizaciones).values(datos.cotizaciones).onConflictDoNothing()
    await tx.insert(t.empresa).values({ id: 1, ...EMPRESA_INICIAL }).onConflictDoNothing()
    await tx
      .insert(t.snapshots)
      .values({ id: "inicial", nombre: "Snapshot inicial (expediente del caso)", datos })
      .onConflictDoNothing()
  })
}

async function listo() {
  g.__carsystemSiembra ??= sembrar().catch((e) => {
    g.__carsystemSiembra = undefined
    throw e
  })
  await g.__carsystemSiembra
}

// ---------- Mapeo fila <-> tipo ----------

function filaReferencia(r: Referencia) {
  return { ...r, nota_asesoria: r.nota_asesoria ?? null }
}

type FilaCot = typeof t.cotizaciones.$inferSelect

function aCotizacion(f: FilaCot): Cotizacion {
  return {
    ...f,
    tipo_cliente: f.tipo_cliente as TipoCliente,
    canal: f.canal as Canal,
    estado: f.estado as Estado,
    borrador_estado: f.borrador_estado as Cotizacion["borrador_estado"],
    urgencia: (f.urgencia ?? null) as Cotizacion["urgencia"],
  }
}

// ---------- Referencias ----------

export async function getReferencias(): Promise<Referencia[]> {
  await listo()
  return db.select().from(t.referencias).orderBy(asc(t.referencias.id))
}

export async function getReferencia(id: string): Promise<Referencia | null> {
  await listo()
  const [r] = await db.select().from(t.referencias).where(eq(t.referencias.id, id))
  return r ?? null
}

export async function actualizarReferencia(id: string, cambios: Partial<Pick<Referencia, "precio_lista" | "margen_minimo_pct">>) {
  const anterior = await getReferencia(id)
  if (!anterior) return null
  const [actual] = await db.update(t.referencias).set(cambios).where(eq(t.referencias.id, id)).returning()
  return { anterior, actual }
}

/** Descuenta una unidad solo si hay existencias, en una sola sentencia (sin carreras). */
export async function descontarExistencia(id: string): Promise<boolean> {
  await listo()
  const filas = await db
    .update(t.referencias)
    .set({ existencias: sql`${t.referencias.existencias} - 1` })
    .where(and(eq(t.referencias.id, id), gt(t.referencias.existencias, 0)))
    .returning({ id: t.referencias.id })
  return filas.length > 0
}

// ---------- Cotizaciones ----------

export async function crearCotizacion(cot: Omit<Cotizacion, "id">): Promise<Cotizacion> {
  await listo()
  const [fila] = await db
    .insert(t.cotizaciones)
    .values({ ...cot, id: crypto.randomUUID() })
    .returning()
  return aCotizacion(fila)
}

/**
 * Actualiza una cotización solo si su estado actual es uno de `desde`.
 * El filtro va en el WHERE, así dos asesores no pueden confirmar ni cerrar dos veces el mismo hilo.
 */
export async function transicionar(id: string, desde: Estado[], cambios: Partial<Cotizacion>): Promise<Cotizacion | null> {
  await listo()
  const { id: _ignorado, ...resto } = cambios
  const [fila] = await db
    .update(t.cotizaciones)
    .set(resto)
    .where(and(eq(t.cotizaciones.id, id), inArray(t.cotizaciones.estado, desde)))
    .returning()
  return fila ? aCotizacion(fila) : null
}

export async function getCotizacion(id: string): Promise<Cotizacion | null> {
  await listo()
  const [fila] = await db.select().from(t.cotizaciones).where(eq(t.cotizaciones.id, id))
  return fila ? aCotizacion(fila) : null
}

export async function listarCotizaciones(): Promise<Cotizacion[]> {
  await listo()
  const filas = await db.select().from(t.cotizaciones).orderBy(desc(t.cotizaciones.creada_en))
  return filas.map(aCotizacion)
}

export async function listarCotizacionesDe(correo: string): Promise<Cotizacion[]> {
  await listo()
  const filas = await db
    .select()
    .from(t.cotizaciones)
    .where(sql`lower(${t.cotizaciones.cliente_correo}) = ${correo.toLowerCase()}`)
    .orderBy(desc(t.cotizaciones.creada_en))
  return filas.map(aCotizacion)
}

// ---------- Empresa ----------

export async function getEmpresa(): Promise<Empresa> {
  await listo()
  const [fila] = await db.select().from(t.empresa).where(eq(t.empresa.id, 1))
  return fila ? { nombre: fila.nombre, logo: fila.logo ?? null } : EMPRESA_INICIAL
}

export async function setEmpresa(cambios: Partial<Empresa>) {
  const anterior = await getEmpresa()
  const nueva = { ...anterior, ...cambios }
  await db
    .insert(t.empresa)
    .values({ id: 1, ...nueva })
    .onConflictDoUpdate({ target: t.empresa.id, set: { nombre: nueva.nombre, logo: nueva.logo } })
  return anterior
}

// ---------- Auditoría (control 6): solo INSERT, nunca UPDATE ni DELETE ----------

export async function registrar(evento: Omit<EventoAuditoria, "id" | "fecha_hora">) {
  const recortar = (v: string | null) => (v && v.length > 240 ? `${v.slice(0, 240)}…` : v)
  await db.insert(t.auditoria).values({
    ...evento,
    id: crypto.randomUUID(),
    valor_anterior: recortar(evento.valor_anterior),
    valor_nuevo: recortar(evento.valor_nuevo),
  })
}

export async function listarAuditoria(): Promise<EventoAuditoria[]> {
  const filas = await db.select().from(t.auditoria).orderBy(asc(t.auditoria.fecha_hora)).limit(1000)
  return filas.map((f) => ({
    ...f,
    fecha_hora: f.fecha_hora.toISOString(),
    rol: f.rol as EventoAuditoria["rol"],
    entidad: f.entidad as EventoAuditoria["entidad"],
  }))
}

// ---------- Respaldo y restauración (control 7) ----------

export async function exportarDatos(): Promise<DatosCaso> {
  const [referencias, cotizaciones, empresa] = await Promise.all([getReferencias(), listarCotizaciones(), getEmpresa()])
  return { referencias, cotizaciones, empresa }
}

export async function listarSnapshots() {
  await listo()
  const filas = await db
    .select({
      id: t.snapshots.id,
      nombre: t.snapshots.nombre,
      creado_en: t.snapshots.creado_en,
      cotizaciones: sql<number>`jsonb_array_length(${t.snapshots.datos}->'cotizaciones')`,
      referencias: sql<number>`jsonb_array_length(${t.snapshots.datos}->'referencias')`,
    })
    .from(t.snapshots)
    .orderBy(asc(t.snapshots.creado_en))
  return filas.map((f) => ({ ...f, creado_en: f.creado_en.toISOString() }))
}

export async function tomarSnapshot(nombre: string) {
  const datos = await exportarDatos()
  const [fila] = await db.insert(t.snapshots).values({ id: crypto.randomUUID(), nombre, datos }).returning()
  // Se conservan el inicial y los más recientes.
  const recientes = db
    .select({ id: t.snapshots.id })
    .from(t.snapshots)
    .where(ne(t.snapshots.id, "inicial"))
    .orderBy(desc(t.snapshots.creado_en))
    .limit(SNAPSHOTS_RECIENTES)
  await db.delete(t.snapshots).where(and(ne(t.snapshots.id, "inicial"), notInArray(t.snapshots.id, recientes)))
  return { id: fila.id, nombre: fila.nombre, creado_en: fila.creado_en.toISOString(), datos }
}

export async function restaurarSnapshot(id: string) {
  await listo()
  const [fila] = await db.select().from(t.snapshots).where(eq(t.snapshots.id, id))
  if (!fila) return null
  const datos = fila.datos as DatosCaso
  await restaurarDatos(datos)
  return { id: fila.id, nombre: fila.nombre, creado_en: fila.creado_en.toISOString(), datos }
}

/** Reemplaza catálogo, cotizaciones y empresa en una transacción. La auditoría no se toca. */
export async function restaurarDatos(datos: DatosCaso) {
  await db.transaction(async (tx) => {
    await tx.delete(t.cotizaciones)
    await tx.delete(t.referencias)
    if (datos.referencias.length) await tx.insert(t.referencias).values(datos.referencias.map(filaReferencia))
    if (datos.cotizaciones.length) await tx.insert(t.cotizaciones).values(datos.cotizaciones)
    await tx
      .insert(t.empresa)
      .values({ id: 1, ...datos.empresa })
      .onConflictDoUpdate({ target: t.empresa.id, set: { nombre: datos.empresa.nombre, logo: datos.empresa.logo } })
  })
}

/** Simulación de incidente: alguien borra todas las cotizaciones. */
export async function borrarCotizaciones() {
  await listo()
  const filas = await db.delete(t.cotizaciones).returning({ id: t.cotizaciones.id })
  return filas.length
}
