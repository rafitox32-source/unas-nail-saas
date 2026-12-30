import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { ETIQUETA_METODO_PAGO } from "@/lib/metodo-pago";
import { formateadorPrecio } from "@/lib/formato";
import { obtenerInstruccionesPago } from "@/lib/instrucciones-pago";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import type { EstadoCita, MetodoPago } from "@/lib/tipos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Consulta tu reserva · Florece",
  robots: { index: false, follow: false },
};

const FORMATEADOR_FECHA = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Lima",
});

const FORMATEADOR_HORA = new Intl.DateTimeFormat("es-PE", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Lima",
});

const ETIQUETA_ESTADO: Record<EstadoCita, string> = {
  pendiente_seña: "Pendiente de abono",
  confirmada: "Confirmada",
  completada: "Completada",
  cancelada: "Cancelada",
  no_asistio: "No asistió",
};

interface DetalleReserva {
  slug_publico: string;
  nombre_negocio: string;
  telefono_negocio: string | null;
  yape_numero: string | null;
  plin_numero: string | null;
  titular_pago: string | null;
  instrucciones_efectivo: string | null;
  fecha_hora_inicio: string;
  estado_cita: EstadoCita;
  metodo_pago: MetodoPago | null;
  es_por_encargo: boolean;
  monto_total: number;
  monto_seña: number;
  monto_seña_pagado: number;
  servicios: { nombre: string; profesional: string | null }[];
}

export default async function PaginaConsultaReserva({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    notFound();
  }

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("detalle_reserva_publica", {
    p_token: token,
  });

  if (error) throw error;
  if (!data) notFound();

  const reserva = data as DetalleReserva;
  const fecha = new Date(reserva.fecha_hora_inicio);
  const fechaFormateada = FORMATEADOR_FECHA.format(fecha);
  const horaFormateada = FORMATEADOR_HORA.format(fecha);
  const pagoRegistrado = reserva.metodo_pago
    ? ETIQUETA_METODO_PAGO[reserva.metodo_pago]
    : "No especificado";
  const instruccionesPago = reserva.metodo_pago
    ? obtenerInstruccionesPago(reserva.metodo_pago, reserva)
    : null;
  const montoPendiente = Math.max(0, reserva.monto_total - reserva.monto_seña_pagado);
  const telefonoWhatsapp = reserva.telefono_negocio?.replace(/\D/g, "") ?? "";
  const mensajeWhatsapp = encodeURIComponent(
    `Hola, quiero coordinar un cambio o cancelar mi reserva de ${reserva.servicios
      .map((servicio) => servicio.nombre)
      .join(" + ")} para el ${fechaFormateada}${reserva.es_por_encargo ? "" : ` a las ${horaFormateada}`}.`,
  );
  const enlaceWhatsapp = telefonoWhatsapp
    ? `https://wa.me/${telefonoWhatsapp}?text=${mensajeWhatsapp}`
    : null;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-10">
      <section className="rounded-3xl border border-borde bg-superficie p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-11 w-11 text-exito" strokeWidth={1.5} />
          <h1 className="font-titulo mt-3 text-2xl font-semibold text-texto-primario">
            Detalles de tu reserva
          </h1>
          <p className="mt-1 text-sm text-texto-secundario">{reserva.nombre_negocio}</p>
          <span className="mt-4 inline-flex rounded-full bg-fondo px-3 py-1 text-xs font-semibold text-texto-primario">
            {ETIQUETA_ESTADO[reserva.estado_cita]}
          </span>
        </div>

        <div className="mt-6 space-y-5 border-t border-borde pt-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">
              {reserva.es_por_encargo ? "Pedido" : "Servicios"}
            </p>
            <ul className="mt-1 space-y-1 text-sm font-medium text-texto-primario">
              {reserva.servicios.map((servicio, indice) => (
                <li key={`${servicio.nombre}-${indice}`}>
                  {servicio.nombre}
                  {servicio.profesional ? ` · ${servicio.profesional}` : ""}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-rosado-texto" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">
                {reserva.es_por_encargo ? "Fecha solicitada" : "Fecha"}
              </p>
              <p className="mt-1 text-sm font-medium capitalize text-texto-primario">
                {fechaFormateada}
              </p>
            </div>
          </div>

          {!reserva.es_por_encargo && (
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-rosado-texto" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">
                  Hora
                </p>
                <p className="mt-1 text-sm font-medium text-texto-primario">{horaFormateada}</p>
              </div>
            </div>
          )}
        </div>

        <dl className="mt-6 space-y-2 rounded-2xl border border-borde bg-fondo p-4 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-texto-secundario">Método de pago</dt>
            <dd className="shrink-0 font-medium text-texto-primario">{pagoRegistrado}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-texto-secundario">Total</dt>
            <dd className="shrink-0 font-semibold text-texto-primario">
              {formateadorPrecio.format(reserva.monto_total)}
            </dd>
          </div>
          {reserva.monto_seña > 0 && (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-texto-secundario">Abono solicitado</dt>
              <dd className="shrink-0 font-medium text-texto-primario">
                {formateadorPrecio.format(reserva.monto_seña)}
              </dd>
            </div>
          )}
          {reserva.monto_seña_pagado > 0 && (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-texto-secundario">Pagado registrado</dt>
              <dd className="shrink-0 font-medium text-texto-primario">
                {formateadorPrecio.format(reserva.monto_seña_pagado)}
              </dd>
            </div>
          )}
          {montoPendiente > 0 && (
            <div className="flex items-baseline justify-between gap-3 border-t border-borde pt-2">
              <dt className="text-texto-secundario">Pendiente</dt>
              <dd className="shrink-0 font-semibold text-texto-primario">
                {formateadorPrecio.format(montoPendiente)}
              </dd>
            </div>
          )}
        </dl>

        {instruccionesPago && (
          <div className="mt-4 rounded-xl bg-dorado-suave p-4">
            <p className="text-sm font-semibold text-texto-primario">
              Cómo pagar con {instruccionesPago.metodo}
            </p>
            <p className="mt-1 text-sm text-texto-primario">{instruccionesPago.detalle}</p>
            {instruccionesPago.destino && (
              <p className="mt-2 break-words text-lg font-bold text-texto-primario">
                {instruccionesPago.destino}
              </p>
            )}
            {instruccionesPago.titular && (
              <p className="mt-1 text-xs text-texto-primario">
                Titular: {instruccionesPago.titular}
              </p>
            )}
          </div>
        )}

        {enlaceWhatsapp ? (
          <a
            href={enlaceWhatsapp}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-rosado py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
          >
            <MessageCircle className="h-4 w-4" />
            Coordinar cambio o cancelación por WhatsApp
          </a>
        ) : (
          <p className="mt-6 rounded-2xl bg-fondo p-4 text-center text-sm text-texto-secundario">
            Para cambiar o cancelar, comunícate directamente con {reserva.nombre_negocio}.
          </p>
        )}

        <Link
          href={`/${reserva.slug_publico}`}
          className="mt-4 block text-center text-sm font-semibold text-rosado-texto hover:text-texto-primario"
        >
          Volver a la página del negocio
        </Link>
      </section>
    </main>
  );
}
