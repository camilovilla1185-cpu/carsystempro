import type { Cotizacion, Referencia } from "./types"

// Precios y existencias SIMULADOS. Reemplazar con productos.csv / inventario.csv del expediente.

export const config = {
  margenMinimoPct: 15,
  descuentoTallerPct: 10,
  vigenciaHoras: 48,
} as const

export const lineaBase = { medianaRespuestaHoras: 4, tasaCierrePct: 45.8, fuente: "COT-01, INT-01" } as const
export const metas = { medianaRespuestaHoras: 2, tasaCierrePct: 60 } as const

const referenciasBase: Omit<Referencia, "margen_minimo_pct">[] = [
  { id: "R01", nombre: "Pastillas de freno delanteras", categoria: "frenos", marca: "Renault", linea: "Logan", anio: 2018, costo: 60000, precio_lista: 95000, existencias: 8 },
  { id: "R02", nombre: "Disco de freno", categoria: "frenos", marca: "Chevrolet", linea: "Spark GT", anio: 2016, costo: 85000, precio_lista: 130000, existencias: 5 },
  { id: "R03", nombre: "Kit de distribución", categoria: "motor", marca: "Mazda", linea: "2", anio: 2017, costo: 210000, precio_lista: 320000, existencias: 0 },
  { id: "R04", nombre: "Bomba de agua", categoria: "motor", marca: "Renault", linea: "Sandero", anio: 2019, costo: 120000, precio_lista: 185000, existencias: 3 },
  { id: "R05", nombre: "Amortiguador delantero", categoria: "suspension", marca: "Kia", linea: "Picanto", anio: 2015, costo: 140000, precio_lista: 215000, existencias: 4 },
  { id: "R06", nombre: "Terminal de dirección", categoria: "suspension", marca: "Chevrolet", linea: "Sail", anio: 2018, costo: 45000, precio_lista: 72000, existencias: 6 },
  { id: "R07", nombre: "Alternador", categoria: "electricos", marca: "Renault", linea: "Logan", anio: 2016, costo: 300000, precio_lista: 460000, existencias: 2, nota_asesoria: "Confirmar el conector (caso PQR-02)" },
  { id: "R08", nombre: "Batería 12V", categoria: "electricos", marca: "Universal", linea: "-", anio: 0, costo: 180000, precio_lista: 265000, existencias: 0, nota_asesoria: "Confirmar el borne, no invertir (caso AT-05)" },
  { id: "R09", nombre: "Radiador", categoria: "refrigeracion", marca: "Mazda", linea: "3", anio: 2014, costo: 230000, precio_lista: 350000, existencias: 1 },
  { id: "R10", nombre: "Electroventilador", categoria: "refrigeracion", marca: "Chevrolet", linea: "Aveo", anio: 2013, costo: 160000, precio_lista: 245000, existencias: 0 },
  { id: "R11", nombre: "Filtro de aceite", categoria: "filtros", marca: "Universal", linea: "-", anio: 0, costo: 12000, precio_lista: 22000, existencias: 20 },
  { id: "R12", nombre: "Filtro de aire", categoria: "filtros", marca: "Renault", linea: "Kwid", anio: 2020, costo: 18000, precio_lista: 32000, existencias: 10 },
]

export const referenciasSeed: Referencia[] = referenciasBase.map((r) => ({ ...r, margen_minimo_pct: config.margenMinimoPct }))

/** Correo del cliente ficticio dueño del historial (está en la lista blanca de integrantes). */
export const CORREO_CLIENTE_DEMO = "cliente@carsystem.test"

/** Historial simulado para que el tablero tenga datos desde el primer momento (solo store en memoria). */
export function historialSeed(): Cotizacion[] {
  const ahora = Date.now()
  const h = (horas: number) => new Date(ahora - horas * 3600_000).toISOString()
  const base = {
    autorizacion_1581: true,
    autoriza_seguimiento: false,
    baja: false,
    cliente_nombre: "Cliente de prueba",
    cliente_correo: CORREO_CLIENTE_DEMO,
    cantidad: 1,
    mensaje: null,
    borrador_ia: null,
    borrador_estado: null,
    urgencia: null,
    mensajes: [],
    vigencia_hasta: null,
  }
  return [
    { ...base, id: "hist-01", referencia_id: "R03", tipo_cliente: "taller", canal: "whatsapp", precio: 288000, estado: "ganada", motivo: "Taller recurrente, aceptó tiempo de importación", usuario: "asesor", creada_en: h(52), respondida_en: h(49), cerrada_en: h(47) },
    { ...base, id: "hist-02", referencia_id: "R08", tipo_cliente: "particular", canal: "instagram", precio: 265000, estado: "perdida", motivo: "Consiguió más barato en otro almacén", usuario: "asesor", creada_en: h(40), respondida_en: h(34), cerrada_en: h(30) },
    { ...base, id: "hist-03", referencia_id: "R01", tipo_cliente: "taller", canal: "telefono", precio: 85500, estado: "ganada", motivo: "Precio de taller y entrega inmediata", usuario: "asesor", creada_en: h(28), respondida_en: h(28), cerrada_en: h(27) },
    { ...base, id: "hist-04", referencia_id: "R10", tipo_cliente: "particular", canal: "whatsapp", precio: 245000, estado: "perdida", motivo: "No quiso esperar el pedido", usuario: "asesor", creada_en: h(26), respondida_en: h(21), cerrada_en: h(20) },
    { ...base, id: "hist-05", referencia_id: "R05", tipo_cliente: "particular", canal: "mostrador", precio: 215000, estado: "ganada", motivo: "Compró en mostrador", usuario: "asesor", creada_en: h(12), respondida_en: h(12), cerrada_en: h(11) },
    { ...base, id: "hist-06", referencia_id: "R03", tipo_cliente: "particular", canal: "whatsapp", precio: null, estado: "pendiente", motivo: null, usuario: null, creada_en: h(1.5), respondida_en: null, cerrada_en: null, mensaje: "Se escucha un golpeteo al encender, Mazda 2 2017" },
  ]
}
