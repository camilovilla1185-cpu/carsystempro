import type { Rol } from "./types"

// Lista blanca de acceso (control 1). Debe coincidir con integrantes.txt del Drive.
// Reemplaza estos correos ficticios por los del equipo y el jurado, o define en Vercel
// la variable CARSYSTEM_INVITADOS con el formato "correo:rol:Nombre;correo:rol:Nombre".

export type Integrante = { correo: string; nombre: string; rol: Rol; grupo: "prueba" | "equipo" | "jurado" }

export const INTEGRANTES_BASE: Integrante[] = [
  { correo: "cliente@carsystem.test", nombre: "Cliente de prueba", rol: "cliente", grupo: "prueba" },
  { correo: "asesor@carsystem.test", nombre: "Asesor de prueba", rol: "asesor", grupo: "prueba" },
  { correo: "gerencia@carsystem.test", nombre: "Gerencia de prueba", rol: "gerencia", grupo: "prueba" },
  { correo: "jurado@carsystem.test", nombre: "Jurado evaluador", rol: "gerencia", grupo: "jurado" },
]

/** Fecha hasta la que la lista blanca está vigente (decisión de nube). */
export const ACCESO_VIGENTE_HASTA = "2026-12-12T23:59:59-05:00"
