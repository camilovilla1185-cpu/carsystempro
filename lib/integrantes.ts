import type { Rol } from "./types"

// Lista blanca de acceso (control 1). Debe coincidir con integrantes.txt del Drive.
// También se pueden sumar correos en Vercel con CARSYSTEM_INVITADOS="correo:rol:Nombre;correo:rol:Nombre".
//
// grupo "rol": cuentas internas para el selector "Ver como". No admiten ingreso directo;
// solo se alcanzan desde una sesión ya verificada con doble factor.

export type Grupo = "equipo" | "prueba" | "rol"
export type Integrante = { correo: string; nombre: string; rol: Rol; grupo: Grupo }

export const INTEGRANTES_BASE: Integrante[] = [
  { correo: "camilovilla1185@gmail.com", nombre: "Camilo Villa", rol: "gerencia", grupo: "equipo" },
  { correo: "moncadavictor85@gmail.com", nombre: "Víctor Moncada", rol: "gerencia", grupo: "equipo" },
  { correo: "garciaalejoisaac@gmail.com", nombre: "Isaac García", rol: "gerencia", grupo: "equipo" },
  { correo: "l.danielst@gmail.com", nombre: "Daniel S.", rol: "gerencia", grupo: "equipo" },
  { correo: "prueba@carsystem.test", nombre: "Cuenta de prueba (jurado)", rol: "gerencia", grupo: "prueba" },
  { correo: "cliente@carsystem.test", nombre: "Vista cliente", rol: "cliente", grupo: "rol" },
  { correo: "asesor@carsystem.test", nombre: "Vista asesor", rol: "asesor", grupo: "rol" },
  { correo: "gerencia@carsystem.test", nombre: "Vista gerencia", rol: "gerencia", grupo: "rol" },
]

/** Fecha hasta la que la lista blanca está vigente (decisión de nube). */
export const ACCESO_VIGENTE_HASTA = "2026-12-12T23:59:59-05:00"
