import { ETIQUETA_METODO_PAGO } from "@/lib/metodo-pago";
import type { MetodoPago } from "@/lib/tipos";

export interface DatosPagoNegocio {
  yape_numero: string | null;
  plin_numero: string | null;
  titular_pago: string | null;
  instrucciones_efectivo: string | null;
}

export interface InstruccionesMetodoPago {
  metodo: string;
  destino: string | null;
  titular: string | null;
  detalle: string;
}

export function obtenerInstruccionesPago(
  metodo: MetodoPago,
  datos: DatosPagoNegocio,
): InstruccionesMetodoPago {
  if (metodo === "yape" || metodo === "plin") {
    const destino = metodo === "yape" ? datos.yape_numero : datos.plin_numero;
    return {
      metodo: ETIQUETA_METODO_PAGO[metodo],
      destino: destino?.trim() || null,
      titular: datos.titular_pago?.trim() || null,
      detalle: destino?.trim()
        ? `Usa este dato para realizar tu pago por ${ETIQUETA_METODO_PAGO[metodo]}.`
        : `El negocio aún no publicó su dato de ${ETIQUETA_METODO_PAGO[metodo]}. Coordina por WhatsApp antes de pagar.`,
    };
  }

  return {
    metodo: ETIQUETA_METODO_PAGO.efectivo,
    destino: null,
    titular: null,
    detalle:
      datos.instrucciones_efectivo?.trim() ||
      "Coordina con el negocio cómo realizar el pago en efectivo.",
  };
}
