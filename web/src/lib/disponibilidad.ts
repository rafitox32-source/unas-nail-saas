import type { HorarioAtencion, RangoOcupado } from "@/lib/tipos";

export const PASO_MINUTOS = 30;

export function hoyISO() {
  const hoy = new Date();
  const desfaseMinutos = hoy.getTimezoneOffset();
  const local = new Date(hoy.getTime() - desfaseMinutos * 60000);
  return local.toISOString().slice(0, 10);
}

// Genera los horarios de inicio que entran completos en el horario de
// atención y no se superponen con ningún turno ya ocupado ese día — la
// clienta elige de una lista de horarios reales, no adivina uno a mano.
export function generarHorariosDisponibles(
  fecha: string,
  duracionMinutos: number,
  horariosOcupados: RangoOcupado[],
  horarioAtencion: HorarioAtencion | null | undefined,
) {
  const disponibles: string[] = [];
  const ahora = new Date();
  const esHoy = fecha === hoyISO();
  const fechaLocal = new Date(`${fecha}T00:00:00`);
  const horarioDia = horarioAtencion?.[fechaLocal.getDay()];
  if (!horarioDia || Number.isNaN(fechaLocal.getTime()) || duracionMinutos <= 0) {
    return disponibles;
  }

  const minutosDesde = convertirHoraAMinutos(horarioDia.desde);
  const minutosHasta = convertirHoraAMinutos(horarioDia.hasta);
  if (minutosDesde === null || minutosHasta === null || minutosHasta <= minutosDesde) {
    return disponibles;
  }

  for (
    let minutos = minutosDesde;
    minutos + duracionMinutos <= minutosHasta;
    minutos += PASO_MINUTOS
  ) {
    const horaTexto = `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
    const inicio = new Date(`${fecha}T${horaTexto}:00`);
    const fin = new Date(inicio.getTime() + duracionMinutos * 60000);

    if (esHoy && inicio <= ahora) continue;

    const seSuperpone = horariosOcupados.some((h) => {
      const ocupadoInicio = new Date(h.inicio);
      const ocupadoFin = new Date(h.fin);
      return inicio < ocupadoFin && fin > ocupadoInicio;
    });

    if (!seSuperpone) disponibles.push(horaTexto);
  }

  return disponibles;
}

function convertirHoraAMinutos(hora: string) {
  const coincidencia = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  if (!coincidencia) return null;
  return Number(coincidencia[1]) * 60 + Number(coincidencia[2]);
}
