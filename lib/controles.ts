export type Control = { n: number; titulo: string; implementacion: string; prueba: string; enlace: string }

export const CONTROLES: Control[] = [
  {
    n: 1,
    titulo: "Acceso autenticado con doble factor",
    implementacion: "Paso 1: correo contra lista blanca (equipo + cuenta de prueba), vigente hasta el 12 de diciembre. Paso 2: código TOTP de 6 dígitos (Google/Microsoft Authenticator), con límite de 5 intentos y bloqueo de códigos reutilizados. Sesión en cookie httpOnly firmada con HMAC que exige el segundo factor.",
    prueba: "Ingresa con externo@gmail.com: «Acceso denegado». Con prueba@carsystem.test, un código incorrecto se rechaza y queda en la auditoría.",
    enlace: "/ingresar",
  },
  {
    n: 2,
    titulo: "Permisos por rol",
    implementacion: "Cliente nunca recibe costo ni margen (se proyectan en el servidor). Asesor ve tarifas en solo lectura. Solo gerencia edita, y el servidor lo vuelve a verificar.",
    prueba: "Entra como asesor y baja a «Tarifas»: los precios no son editables.",
    enlace: "/asesor",
  },
  {
    n: 3,
    titulo: "Validación de entradas + Ley 1581",
    implementacion: "Campos obligatorios, regex de correo, cantidad entera 1–20 y referencia del catálogo, validados en cliente y servidor. Dos casillas independientes desmarcadas por defecto.",
    prueba: "En /cliente elige una pieza y envía vacío, con un correo sin @ o sin marcar la Ley 1581.",
    enlace: "/cliente",
  },
  {
    n: 4,
    titulo: "Protección de secretos",
    implementacion: "La IA se llama desde una Server Action vía Vercel AI Gateway (OIDC). No hay variables NEXT_PUBLIC_ con llaves; SESSION_SECRET vive solo en el servidor.",
    prueba: "F12 → Sources y Network: no aparece ninguna llave ni webhook.",
    enlace: "/seguridad#nube",
  },
  {
    n: 5,
    titulo: "Uso exclusivo de datos del caso",
    implementacion: "Solo las 12 referencias oficiales y clientes ficticios con correos del equipo. El respaldo importado se rechaza si no trae exactamente esas 12.",
    prueba: "Revisa el catálogo y el historial: no hay datos reales de terceros.",
    enlace: "/seguridad#datos",
  },
  {
    n: 6,
    titulo: "Trazabilidad (auditoría)",
    implementacion: "audit_log con fecha_hora, usuario_correo, rol, entidad, acción, valor anterior y nuevo en cada cambio de estado, precio, tarifa, sesión e identidad.",
    prueba: "Cierra un hilo en /asesor y míralo aparecer al instante en la tabla de abajo.",
    enlace: "/seguridad#auditoria",
  },
  {
    n: 7,
    titulo: "Respaldo y restauración",
    implementacion: "Snapshot inicial + snapshots manuales y automáticos, descarga JSON y restauración desde archivo validado.",
    prueba: "Pulsa «Simular borrado» y luego «Restaurar snapshot inicial»: el cronómetro debe marcar menos de 30 s.",
    enlace: "/seguridad#restauracion",
  },
  {
    n: 8,
    titulo: "Límites de la IA",
    implementacion: "La IA guarda un BORRADOR_IA que el cliente no ve. Solo «Aprobar y enviar al cliente» lo publica. Máximo 2 seguimientos y enlace de baja firmado. La IA no puede escribir precios.",
    prueba: "Redacta con IA en /asesor y revisa /cliente: el mensaje no aparece hasta aprobarlo.",
    enlace: "/asesor",
  },
]
