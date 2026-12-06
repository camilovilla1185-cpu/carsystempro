import { formatoHora } from "@/lib/format"
import type { EventoAuditoria } from "@/lib/types"

// El "hilo": cada evento con quién lo tocó y cuándo (trazabilidad).
export function HiloTimeline({ eventos }: { eventos: EventoAuditoria[] }) {
  if (!eventos.length) return null
  return (
    <ol aria-label="Trazabilidad del hilo" className="relative flex flex-col gap-3 border-l-2 border-accent/40 pl-4">
      {eventos.map((e) => (
        <li key={e.id} className="relative text-xs leading-relaxed">
          <span className="absolute -left-[1.4rem] top-1 size-2.5 rounded-full border-2 border-card bg-accent" aria-hidden="true" />
          <span className="font-semibold text-foreground">{e.accion}</span>
          <span className="text-muted-foreground"> · {e.usuario_correo} ({e.rol}) · {formatoHora(e.fecha_hora)}</span>
          {(e.valor_anterior || e.valor_nuevo) && (
            <span className="block text-muted-foreground">
              {e.valor_anterior && <>{e.valor_anterior} → </>}
              {e.valor_nuevo}
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}
