import "server-only"

// Base de conocimiento que usa la IA para redactar borradores. La mantiene el frente de Contenidos.
// Regla: solo información general del negocio. Nunca precios, descuentos, fechas de entrega ni existencias.

export type EntradaConocimiento = { id: string; pregunta: string; respuesta: string }

export const BASE_CONOCIMIENTO: EntradaConocimiento[] = [
  { id: "BC-01", pregunta: "¿Qué necesito para confirmar la compatibilidad de un repuesto?", respuesta: "Marca, línea y año del vehículo y, si es posible, una foto de la pieza o de su referencia grabada." },
  { id: "BC-02", pregunta: "¿Sirve el número VIN o la placa?", respuesta: "Sí. Con el VIN o la tarjeta de propiedad el asesor confirma la versión exacta del motor y evita devoluciones." },
  { id: "BC-03", pregunta: "¿Los repuestos tienen garantía?", respuesta: "Sí, todos tienen garantía del fabricante. El asesor confirma el tiempo de garantía de cada referencia." },
  { id: "BC-04", pregunta: "¿Qué pasa si el repuesto no está en bodega?", respuesta: "El asesor lo revisa con proveedores y confirma disponibilidad y tiempo de llegada antes de cualquier compromiso." },
  { id: "BC-05", pregunta: "¿Atienden talleres?", respuesta: "Sí. Los talleres tienen condiciones comerciales propias que el asesor aplica al confirmar la cotización." },
  { id: "BC-06", pregunta: "¿Dónde están ubicados?", respuesta: "Carsystem es una distribuidora de repuestos en Medellín. También atendemos por WhatsApp, Instagram, teléfono y correo." },
  { id: "BC-07", pregunta: "¿Hacen envíos?", respuesta: "Sí, dentro del área metropolitana y a otras ciudades. El asesor confirma la opción y el tiempo según el destino." },
  { id: "BC-08", pregunta: "¿Se puede cambiar un repuesto si no sirve?", respuesta: "Sí, si la pieza está sin instalar y en su empaque original. Por eso confirmamos compatibilidad antes de despachar." },
  { id: "BC-09", pregunta: "¿Cuánto dura una cotización?", respuesta: "Cada cotización trae una fecha de vigencia. Después de esa fecha el asesor la actualiza." },
  { id: "BC-10", pregunta: "¿El carro hace un ruido o falla, qué repuesto necesito?", respuesta: "El asesor orienta, pero el diagnóstico definitivo lo hace un mecánico. Recomendamos revisar el vehículo antes de comprar." },
]

export function conocimientoComoTexto() {
  return BASE_CONOCIMIENTO.map((e) => `- ${e.pregunta}\n  ${e.respuesta}`).join("\n")
}
