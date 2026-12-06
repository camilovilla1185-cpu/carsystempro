import "server-only"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import * as schema from "./schema"

// globalThis evita abrir un pool nuevo en cada recarga en caliente de desarrollo.
const g = globalThis as unknown as { __carsystemPool?: Pool }

export const pool = (g.__carsystemPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 }))
export const db = drizzle(pool, { schema })
