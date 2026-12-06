"use server"

import { revalidatePath } from "next/cache"
import { formatoPesos } from "../format"
import { autorizar } from "../sesion"
import {
  actualizarReferencia,
  borrarCotizaciones,
  getEmpresa,
  getReferencia,
  registrar,
  restaurarDatos,
  restaurarSnapshot,
  setEmpresa,
  tomarSnapshot,
  type DatosCaso,
} from "../store"
import { referenciasSeed } from "../seed"
import type { Resultado } from "../types"

// ---------- Tarifas (control 2: solo gerencia edita precios y márgenes) ----------

export async function actualizarTarifa(id: string, precioLista: number, margenPct: number): Promise<Resultado<null>> {
  const auth = await autorizar("editarTarifas")
  if ("error" in auth) return { ok: false, error: auth.error }
  const { sesion } = auth

  const ref = await getReferencia(id)
  if (!ref) return { ok: false, error: "Referencia no encontrada." }
  const precio = Math.round(Number(precioLista))
  const margen = Math.round(Number(margenPct) * 10) / 10
  if (!Number.isFinite(precio) || precio <= 0 || precio > 100_000_000) return { ok: false, error: "Precio de lista inválido." }
  if (!Number.isFinite(margen) || margen < 0 || margen > 300) return { ok: false, error: "El margen debe estar entre 0 % y 300 %." }
  const piso = Math.ceil(ref.costo * (1 + margen / 100))
  if (precio < piso) return { ok: false, error: `El precio de lista (${formatoPesos(precio)}) queda bajo el piso de ${formatoPesos(piso)}.` }
  if (precio === ref.precio_lista && margen === ref.margen_minimo_pct) return { ok: true, data: null }

  const r = await actualizarReferencia(id, { precio_lista: precio, margen_minimo_pct: margen })
  if (!r) return { ok: false, error: "No se pudo actualizar." }
  await registrar({
    usuario_correo: sesion.correo,
    rol: sesion.rol,
    entidad: "referencia",
    entidad_id: id,
    accion: "tarifa modificada",
    valor_anterior: `${formatoPesos(r.anterior.precio_lista)} · margen ${r.anterior.margen_minimo_pct}%`,
    valor_nuevo: `${formatoPesos(precio)} · margen ${margen}%`,
  })
  revalidatePath("/", "layout")
  return { ok: true, data: null }
}

// ---------- Identidad de la empresa (logo) ----------

const TIPOS_LOGO: Record<string, (b: Uint8Array) => boolean> = {
  "image/png": (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/webp": (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
}
const MAX_LOGO_BYTES = 512 * 1024

export async function actualizarEmpresa(formData: FormData): Promise<Resultado<null>> {
  const auth = await autorizar("administrar")
  if ("error" in auth) return { ok: false, error: auth.error }
  const { sesion } = auth
  const anterior = await getEmpresa()

  const nombre = String(formData.get("nombre") ?? "").trim().slice(0, 60)
  if (nombre.length < 2) return { ok: false, error: "Escribe el nombre de la empresa." }

  const archivo = formData.get("logo")
  let logo = anterior.logo
  if (archivo instanceof File && archivo.size > 0) {
    // SVG no se acepta: puede contener scripts.
    const validar = TIPOS_LOGO[archivo.type]
    if (!validar) return { ok: false, error: "Formato no permitido. Usa PNG, JPG o WEBP." }
    if (archivo.size > MAX_LOGO_BYTES) return { ok: false, error: "El logo debe pesar máximo 512 KB." }
    const bytes = new Uint8Array(await archivo.arrayBuffer())
    if (!validar(bytes)) return { ok: false, error: "El archivo no corresponde a una imagen válida." }
    logo = { tipo: archivo.type, base64: Buffer.from(bytes).toString("base64"), actualizado_en: new Date().toISOString() }
  }
  if (formData.get("quitarLogo") === "1") logo = null

  await setEmpresa({ nombre, logo })
  await registrar({
    usuario_correo: sesion.correo,
    rol: sesion.rol,
    entidad: "empresa",
    entidad_id: null,
    accion: "identidad actualizada",
    valor_anterior: `${anterior.nombre} · logo: ${anterior.logo ? "sí" : "no"}`,
    valor_nuevo: `${nombre} · logo: ${logo ? (logo === anterior.logo ? "sin cambio" : "nuevo") : "no"}`,
  })
  revalidatePath("/", "layout")
  return { ok: true, data: null }
}

// ---------- Respaldo y restauración (control 7) ----------

export async function simularBorrado(): Promise<Resultado<{ borradas: number }>> {
  const auth = await autorizar("administrar")
  if ("error" in auth) return { ok: false, error: auth.error }
  const { sesion } = auth
  await tomarSnapshot(`Automático antes del borrado (${sesion.correo})`)
  const n = await borrarCotizaciones()
  await registrar({ usuario_correo: sesion.correo, rol: sesion.rol, entidad: "datos", entidad_id: null, accion: "SIMULACIÓN: borrado de cotizaciones", valor_anterior: `${n} cotizaciones`, valor_nuevo: "0 cotizaciones" })
  revalidatePath("/", "layout")
  return { ok: true, data: { borradas: n } }
}

export async function crearSnapshot(): Promise<Resultado<null>> {
  const auth = await autorizar("administrar")
  if ("error" in auth) return { ok: false, error: auth.error }
  const s = await tomarSnapshot(`Manual (${auth.sesion.correo})`)
  await registrar({ usuario_correo: auth.sesion.correo, rol: auth.sesion.rol, entidad: "datos", entidad_id: s.id, accion: "snapshot creado", valor_anterior: null, valor_nuevo: `${s.datos.cotizaciones.length} cotizaciones` })
  revalidatePath("/seguridad")
  return { ok: true, data: null }
}

export async function restaurar(snapshotId: string): Promise<Resultado<{ ms: number; cotizaciones: number }>> {
  const auth = await autorizar("administrar")
  if ("error" in auth) return { ok: false, error: auth.error }
  const inicio = performance.now()
  const s = await restaurarSnapshot(String(snapshotId))
  if (!s) return { ok: false, error: "Snapshot no encontrado." }
  const ms = Math.round(performance.now() - inicio)
  await registrar({ usuario_correo: auth.sesion.correo, rol: auth.sesion.rol, entidad: "datos", entidad_id: s.id, accion: "restauración desde snapshot", valor_anterior: null, valor_nuevo: `${s.nombre} · ${s.datos.cotizaciones.length} cotizaciones · ${ms} ms` })
  revalidatePath("/", "layout")
  return { ok: true, data: { ms, cotizaciones: s.datos.cotizaciones.length } }
}

/** Restaura desde el archivo JSON descargado en /api/respaldo. Valida estructura y referencias del caso. */
export async function restaurarDesdeArchivo(formData: FormData): Promise<Resultado<{ cotizaciones: number }>> {
  const auth = await autorizar("administrar")
  if ("error" in auth) return { ok: false, error: auth.error }
  const archivo = formData.get("archivo")
  if (!(archivo instanceof File) || archivo.size === 0) return { ok: false, error: "Selecciona el archivo de respaldo." }
  if (archivo.size > 3 * 1024 * 1024) return { ok: false, error: "El respaldo supera 3 MB." }

  let datos: DatosCaso
  try {
    const json = JSON.parse(await archivo.text())
    datos = json?.datos ?? json
  } catch {
    return { ok: false, error: "El archivo no es un JSON válido." }
  }

  const idsCaso = new Set(referenciasSeed.map((r) => r.id))
  const valido =
    Array.isArray(datos?.referencias) &&
    Array.isArray(datos?.cotizaciones) &&
    typeof datos?.empresa?.nombre === "string" &&
    datos.referencias.length === idsCaso.size &&
    datos.referencias.every((r) => idsCaso.has(r?.id) && typeof r.costo === "number" && typeof r.precio_lista === "number") &&
    datos.cotizaciones.every((c) => typeof c?.id === "string" && idsCaso.has(c.referencia_id) && Array.isArray(c.mensajes))
  if (!valido) return { ok: false, error: "El respaldo no tiene la estructura del caso (12 referencias oficiales)." }

  await tomarSnapshot(`Automático antes de importar (${auth.sesion.correo})`)
  await restaurarDatos(datos)
  await registrar({ usuario_correo: auth.sesion.correo, rol: auth.sesion.rol, entidad: "datos", entidad_id: null, accion: "restauración desde archivo JSON", valor_anterior: null, valor_nuevo: `${archivo.name} · ${datos.cotizaciones.length} cotizaciones` })
  revalidatePath("/", "layout")
  return { ok: true, data: { cotizaciones: datos.cotizaciones.length } }
}
