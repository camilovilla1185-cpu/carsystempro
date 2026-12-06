import { bigint, bigserial, boolean, doublePrecision, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import type { Empresa, Mensaje } from "../types"

// Refleja las tablas creadas en Neon. Las fechas de negocio se guardan como texto ISO
// para conservar exactamente el formato que usan las pantallas y los reportes.

export const referencias = pgTable("referencias", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  categoria: text("categoria").notNull(),
  marca: text("marca").notNull(),
  linea: text("linea").notNull(),
  anio: integer("anio").notNull(),
  costo: integer("costo").notNull(),
  precio_lista: integer("precio_lista").notNull(),
  margen_minimo_pct: doublePrecision("margen_minimo_pct").notNull(),
  existencias: integer("existencias").notNull(),
  nota_asesoria: text("nota_asesoria"),
})

export const cotizaciones = pgTable("cotizaciones", {
  id: text("id").primaryKey(),
  referencia_id: text("referencia_id").notNull(),
  cliente_nombre: text("cliente_nombre").notNull(),
  cliente_correo: text("cliente_correo").notNull(),
  cantidad: integer("cantidad").notNull(),
  tipo_cliente: text("tipo_cliente").notNull(),
  canal: text("canal").notNull(),
  autorizacion_1581: boolean("autorizacion_1581").notNull(),
  autoriza_seguimiento: boolean("autoriza_seguimiento").notNull(),
  baja: boolean("baja").notNull().default(false),
  mensaje: text("mensaje"),
  precio: integer("precio"),
  vigencia_hasta: text("vigencia_hasta"),
  estado: text("estado").notNull(),
  motivo: text("motivo"),
  borrador_ia: text("borrador_ia"),
  borrador_estado: text("borrador_estado"),
  urgencia: text("urgencia"),
  mensajes: jsonb("mensajes").$type<Mensaje[]>().notNull().default([]),
  usuario: text("usuario"),
  creada_en: text("creada_en").notNull(),
  respondida_en: text("respondida_en"),
  cerrada_en: text("cerrada_en"),
})

export const empresa = pgTable("empresa", {
  id: integer("id").primaryKey(),
  nombre: text("nombre").notNull(),
  logo: jsonb("logo").$type<Empresa["logo"]>(),
})

export const auditoria = pgTable("auditoria", {
  id: text("id").primaryKey(),
  fecha_hora: timestamp("fecha_hora", { withTimezone: true }).notNull().defaultNow(),
  usuario_correo: text("usuario_correo").notNull(),
  rol: text("rol").notNull(),
  entidad: text("entidad").notNull(),
  entidad_id: text("entidad_id"),
  accion: text("accion").notNull(),
  valor_anterior: text("valor_anterior"),
  valor_nuevo: text("valor_nuevo"),
})

export const snapshots = pgTable("snapshots", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  creado_en: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  datos: jsonb("datos").notNull(),
})

export const dosFactor = pgTable("dos_factor", {
  correo: text("correo").primaryKey(),
  activado_en: timestamp("activado_en", { withTimezone: true }),
  ultimo_paso: bigint("ultimo_paso", { mode: "number" }).notNull().default(0),
})

export const intentosFallidos = pgTable("intentos_fallidos", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  clave: text("clave").notNull(),
  tipo: text("tipo").notNull(),
  motivo: text("motivo"),
  creado_en: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
})

export const configuracion = pgTable("configuracion", {
  clave: text("clave").primaryKey(),
  valor: text("valor").notNull(),
})
