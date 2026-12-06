type Fila = { id: number; clave: string; tipo: string; motivo: string | null; creado_en: Date }

export function TablaIntentos({ filas }: { filas: Fila[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-primary">Intentos fallidos recientes (guardados en Neon)</h3>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Más de 10 correos fallidos por IP o 5 códigos fallidos por usuario en 10 minutos bloquean el ingreso. El límite sobrevive reinicios y despliegues.
      </p>
      {filas.length === 0 ? (
        <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-border">Sin intentos fallidos en los últimos 7 días.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Fecha y hora</th>
                <th scope="col" className="px-4 py-2 font-medium">Origen</th>
                <th scope="col" className="px-4 py-2 font-medium">Paso</th>
                <th scope="col" className="px-4 py-2 font-medium">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filas.map((f) => (
                <tr key={f.id}>
                  <td className="whitespace-nowrap px-4 py-2 text-muted-foreground">
                    {new Date(f.creado_en).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">{f.clave}</td>
                  <td className="px-4 py-2">{f.tipo === "codigo" ? "Código 2FA" : "Correo"}</td>
                  <td className="px-4 py-2 text-muted-foreground">{f.motivo ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
