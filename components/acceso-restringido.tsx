import { Lock } from "lucide-react"

export function AccesoRestringido({ rolesPermitidos }: { rolesPermitidos: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl bg-card p-8 text-center shadow-sm">
      <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
        <Lock className="size-5" aria-hidden="true" />
      </span>
      <h1 className="text-lg font-bold text-primary">Pantalla restringida</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Esta vista es para <b className="text-foreground">{rolesPermitidos}</b>. Cambia el usuario de prueba en la barra superior.
      </p>
    </div>
  )
}
