import { formatoHora } from "@/lib/format"
import type { EventoAuditoria } from "@/lib/types"

export function TablaAuditoria({ eventos, limite = 40 }: { eventos: EventoAuditoria[]; limite?: number }) {
  const visibles = eventos.slice(0, limite)
  return (
    <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
      <table className="w-full min-w-[760px] text-xs">
        <caption className="sr-only">Registro de auditoría, más reciente primero</caption>
        <thead className="bg-muted text-left text-muted-foreground">
          <tr>
            {["Fecha y hora", "Usuario", "Rol", "Entidad", "Acción", "Anterior → nuevo"].map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {visibles.map((e) => (
            <tr key={e.id} className="align-top">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-muted-foreground">{formatoHora(e.fecha_hora)}</td>
              <td className="px-3 py-2">{e.usuario_correo}</td>
              <td className="px-3 py-2">{e.rol}</td>
              <td className="px-3 py-2 text-muted-foreground">{e.entidad}{e.entidad_id ? ` #${e.entidad_id.slice(0, 8)}` : ""}</td>
              <td className="px-3 py-2 font-medium text-foreground">{e.accion}</td>
              <td className="px-3 py-2 text-muted-foreground">{e.valor_anterior ? `${e.valor_anterior} → ` : ""}{e.valor_nuevo ?? ""}</td>
            </tr>
          ))}
          {visibles.length === 0 && (
            <tr><td colSpan={6} className="px-3 py-4 text-center text-muted-foreground">Sin eventos.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
