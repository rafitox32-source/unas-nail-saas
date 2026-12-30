"use client";

import { useEffect, useRef, useState } from "react";
import {
  X,
  AlertCircle,
  User,
  Phone,
  Tag,
  Loader2,
  CheckCircle2,
  MessageCircle,
  Clock,
  Info,
  Wallet,
  MessageSquareText,
  RefreshCw,
} from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/cliente";
import { CampoConIcono } from "@/components/campo-con-icono";
import { formateadorPrecio } from "@/lib/formato";
import { generarHorariosDisponibles, hoyISO } from "@/lib/disponibilidad";
import { ETIQUETA_METODO_PAGO, ICONO_METODO_PAGO, CLASES_METODO_PAGO } from "@/lib/metodo-pago";
import { obtenerInstruccionesPago } from "@/lib/instrucciones-pago";
import type { DatosPagoNegocio } from "@/lib/instrucciones-pago";
import type { HorarioAtencion, Servicio, Personal, RangoOcupado, MetodoPago } from "@/lib/tipos";
import { useTrampaFoco } from "@/components/publico/use-trampa-foco";

const METODOS_PAGO: MetodoPago[] = ["yape", "plin", "efectivo"];
const FORMATEADOR_FECHA = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function ModalReservaCombo({
  servicios,
  personal,
  idNegocio,
  nombreNegocio,
  horarioAtencion,
  datosPago,
  urlWhatsapp,
  politicaCancelacion,
  alCerrar,
}: {
  servicios: Servicio[];
  personal: Personal[];
  idNegocio: string;
  nombreNegocio: string;
  horarioAtencion: HorarioAtencion;
  datosPago: DatosPagoNegocio;
  urlWhatsapp: string | null;
  politicaCancelacion: string | null;
  alCerrar: () => void;
}) {
  const refTarjetaModal = useRef<HTMLDivElement>(null);
  useTrampaFoco(refTarjetaModal, alCerrar);
  const serviciosConOpciones = servicios.map((servicio) => ({
    servicio,
    opciones: personal.filter((p) => servicio.ids_empleados.includes(p.id)),
  }));
  const serviciosQueRequierenEleccion = serviciosConOpciones.filter((s) => s.opciones.length > 1);

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [notasClienta, setNotasClienta] = useState("");
  const [empleadaPorServicio, setEmpleadaPorServicio] = useState<Record<string, string>>({});
  const [fecha, setFecha] = useState(hoyISO());
  const [hora, setHora] = useState("");
  const [horariosDisponibles, setHorariosDisponibles] = useState<string[]>([]);
  const [cargandoHorarios, setCargandoHorarios] = useState(false);
  const [errorHorarios, setErrorHorarios] = useState(false);
  const [intentoHorarios, setIntentoHorarios] = useState(0);
  const [metodoPago, setMetodoPago] = useState<MetodoPago | "">("");
  const [codigoPromocional, setCodigoPromocional] = useState("");
  const [promoValidada, setPromoValidada] = useState<{
    tipo_descuento: "porcentaje" | "monto_fijo";
    valor_descuento: number;
  } | null>(null);
  const [promoInvalida, setPromoInvalida] = useState(false);
  const [validandoPromo, setValidandoPromo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seccionConError, setSeccionConError] = useState<
    "profesionales" | "hora" | "metodoPago" | null
  >(null);
  const refProfesionales = useRef<HTMLDivElement>(null);
  const refFecha = useRef<HTMLDivElement>(null);
  const refHorario = useRef<HTMLDivElement>(null);
  const refMetodoPago = useRef<HTMLDivElement>(null);
  const [resultado, setResultado] = useState<{
    token: string;
    id_grupo_reserva: string;
    monto_total: number;
    monto_seña: number;
    descuento_aplicado: number;
  } | null>(null);

  const faltaElegirProfesional = serviciosQueRequierenEleccion.some(
    (s) => !empleadaPorServicio[s.servicio.id],
  );
  const duracionMaxima = Math.max(...servicios.map((s) => s.duracion_minutos));
  const precioTotal = servicios.reduce((suma, s) => suma + s.precio, 0);
  const señaTotal = servicios.reduce((suma, s) => suma + s.monto_seña, 0);

  // Empleada resuelta por servicio: automática si hay 0 o 1 asignada,
  // elegida por la clienta si hay 2+.
  function empleadaResuelta(servicio: Servicio) {
    const opciones = personal.filter((p) => servicio.ids_empleados.includes(p.id));
    if (opciones.length === 1) return opciones[0].id;
    if (opciones.length > 1) return empleadaPorServicio[servicio.id] ?? null;
    return null;
  }

  useEffect(() => {
    if (!fecha || faltaElegirProfesional) return;
    let cancelado = false;
    const supabase = crearClienteNavegador();
    setCargandoHorarios(true);
    setHora("");

    const idsDistintos = Array.from(
      new Set(servicios.map((s) => empleadaResuelta(s) ?? "sin-empleada")),
    );

    Promise.all(
      idsDistintos.map((id) =>
        supabase
          .rpc("horarios_ocupados", {
            p_id_negocio: idNegocio,
            p_fecha: fecha,
            p_id_empleado: id === "sin-empleada" ? null : id,
          })
          .then(({ data, error }) => {
            if (error) throw error;
            return data ?? [];
          }),
      ),
    ).then((listas) => {
      if (cancelado) return;
      const combinados: RangoOcupado[] = listas.flat();
      setHorariosDisponibles(
        generarHorariosDisponibles(fecha, duracionMaxima, combinados, horarioAtencion),
      );
      setErrorHorarios(false);
      setCargandoHorarios(false);
    }).catch(() => {
      if (cancelado) return;
      setErrorHorarios(true);
      setCargandoHorarios(false);
    });

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    fecha,
    idNegocio,
    faltaElegirProfesional,
    JSON.stringify(empleadaPorServicio),
    intentoHorarios,
  ]);

  useEffect(() => {
    const codigo = codigoPromocional.trim();
    if (!codigo) {
      setPromoValidada(null);
      setPromoInvalida(false);
      return;
    }
    let cancelado = false;
    const supabase = crearClienteNavegador();
    setValidandoPromo(true);
    const temporizador = setTimeout(() => {
      supabase
        .rpc("validar_codigo_promocional", { p_id_negocio: idNegocio, p_codigo: codigo })
        .maybeSingle()
        .then(({ data, error: errorRpc }) => {
          if (cancelado) return;
          setValidandoPromo(false);
          if (errorRpc || !data) {
            setPromoValidada(null);
            setPromoInvalida(true);
          } else {
            setPromoValidada(data as { tipo_descuento: "porcentaje" | "monto_fijo"; valor_descuento: number });
            setPromoInvalida(false);
          }
        });
    }, 500);
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [codigoPromocional, idNegocio]);

  const precioConDescuento = (() => {
    if (!promoValidada) return null;
    const descuento =
      promoValidada.tipo_descuento === "porcentaje"
        ? (precioTotal * promoValidada.valor_descuento) / 100
        : promoValidada.valor_descuento;
    return Math.max(0, precioTotal - Math.min(descuento, precioTotal));
  })();

  function irAError(seccion: "profesionales" | "hora" | "metodoPago", mensaje: string) {
    setError(mensaje);
    setSeccionConError(seccion);
    const ref =
      seccion === "profesionales" ? refProfesionales : seccion === "hora" ? refHorario : refMetodoPago;
    ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function alEnviar(evento: React.FormEvent) {
    evento.preventDefault();
    setError(null);

    if (faltaElegirProfesional) {
      irAError("profesionales", "Te faltó elegir quién atiende cada servicio — mirá arriba ↑");
      return;
    }
    if (!hora) {
      irAError("hora", "Te faltó elegir un horario — mirá arriba ↑");
      return;
    }
    if (!metodoPago) {
      irAError("metodoPago", "Te faltó elegir cómo vas a pagar — mirá arriba ↑");
      return;
    }

    const fechaHoraInicio = new Date(`${fecha}T${hora}:00`);
    setEnviando(true);

    const items = servicios.map((s) => ({
      id_servicio: s.id,
      id_empleado: empleadaResuelta(s),
    }));

    const supabase = crearClienteNavegador();
    const { data, error: errorRpc } = await supabase
      .rpc("crear_apartado_multiple_con_consulta", {
        p_id_negocio: idNegocio,
        p_items: items,
        p_nombre_clienta: nombre,
        p_telefono_clienta: telefono,
        p_fecha_hora_inicio: fechaHoraInicio.toISOString(),
        p_codigo_promocional: codigoPromocional.trim() || null,
        p_metodo_pago: metodoPago,
        p_notas_clienta: notasClienta.trim() || null,
      })
      .single();

    setEnviando(false);

    if (errorRpc) {
      setError(errorRpc.message.replace(/^.*?:\s*/, ""));
      return;
    }

    setResultado(
      data as {
        token: string;
        id_grupo_reserva: string;
        monto_total: number;
        monto_seña: number;
        descuento_aplicado: number;
      },
    );

    fetch("/api/notificaciones/nueva-reserva", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idNegocio,
        nombreClienta: nombre,
        nombreServicio: servicios.map((s) => s.nombre).join(" + "),
      }),
    }).catch(() => {});
  }

  const esEfectivo = metodoPago === "efectivo";
  const instruccionesPago = metodoPago ? obtenerInstruccionesPago(metodoPago, datosPago) : null;
  const requiereComprobante = resultado != null && resultado.monto_seña > 0 && !esEfectivo;
  const listaServicios = servicios.map((s) => s.nombre).join(" + ");
  const fechaFormateada = FORMATEADOR_FECHA.format(new Date(`${fecha}T00:00:00`));
  const urlConsulta =
    resultado && typeof window !== "undefined"
      ? `${window.location.origin}/reserva/${resultado.token}`
      : null;

  const urlWhatsappConfirmacion =
    resultado && urlWhatsapp
      ? requiereComprobante
        ? `${urlWhatsapp}%0AServicios: ${encodeURIComponent(listaServicios)}%0AFecha: ${fecha} ${hora}%0AAdjunto el comprobante del abono (${formateadorPrecio.format(resultado.monto_seña)}).%0AConsulta privada: ${encodeURIComponent(urlConsulta ?? "")}`
        : `${urlWhatsapp}%0AServicios: ${encodeURIComponent(listaServicios)}%0AFecha: ${fecha} ${hora}%0AConfirmo mi cita${esEfectivo ? ", pago en efectivo" : ""}.%0AConsulta privada: ${encodeURIComponent(urlConsulta ?? "")}`
      : urlWhatsapp;
  const urlWhatsappSinTurnos = urlWhatsapp
    ? `${urlWhatsapp}%0A${encodeURIComponent(
        `No encuentro un horario para ${listaServicios} el ${fechaFormateada}. ¿Me ayudan a coordinar?`,
      )}`
    : null;

  return (
    <div
      className="animar-fondo-modal fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6"
      onClick={alCerrar}
    >
      <div
        ref={refTarjetaModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-reserva-combo"
        tabIndex={-1}
        className="animar-hoja-modal max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-superficie p-6 shadow-2xl sm:animar-tarjeta-modal sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {resultado ? (
          <div className="animar-aparecer text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-exito" strokeWidth={1.5} />
            <h3
              id="titulo-reserva-combo"
              className="font-titulo mt-3 text-2xl font-semibold text-texto-primario"
            >
              ¡Cita reservada!
            </h3>
            <dl className="mt-5 space-y-2 rounded-2xl border border-borde bg-fondo p-4 text-left text-sm">
              <div>
                <dt className="text-xs text-texto-secundario">Servicios</dt>
                <dd>
                  <ul className="font-semibold text-texto-primario">
                    {servicios.map((servicio) => {
                      const idEmpleado = empleadaResuelta(servicio);
                      const profesional = personal.find((persona) => persona.id === idEmpleado);
                      return (
                        <li key={servicio.id}>
                          {servicio.nombre}
                          {profesional ? ` · ${profesional.nombre}` : ""}
                        </li>
                      );
                    })}
                  </ul>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-texto-secundario">Día</dt>
                <dd className="font-semibold capitalize text-texto-primario">{fechaFormateada}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-secundario">Hora</dt>
                <dd className="font-semibold text-texto-primario">{hora}</dd>
              </div>
              <div>
                <dt className="text-xs text-texto-secundario">Método de pago</dt>
                <dd className="font-semibold text-texto-primario">
                  {ETIQUETA_METODO_PAGO[metodoPago as MetodoPago]}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-borde pt-2">
                <dt className="text-texto-secundario">Total</dt>
                <dd className="shrink-0 font-semibold text-texto-primario">
                  {formateadorPrecio.format(resultado.monto_total)}
                </dd>
              </div>
              {resultado.monto_seña > 0 && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-texto-secundario">Abono</dt>
                  <dd className="shrink-0 font-semibold text-texto-primario">
                    {formateadorPrecio.format(resultado.monto_seña)}
                  </dd>
                </div>
              )}
            </dl>
            {resultado.descuento_aplicado > 0 && (
              <p className="mt-2 text-sm font-semibold text-exito">
                Código aplicado: −{formateadorPrecio.format(resultado.descuento_aplicado)} · Nuevo
                total {formateadorPrecio.format(resultado.monto_total)}
              </p>
            )}
            {instruccionesPago && (
              <div className="mt-4 rounded-xl bg-dorado-suave p-4 text-left">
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
            <p className="mt-3 text-sm text-texto-secundario">
              {resultado.monto_seña > 0 ? (
                esEfectivo ? (
                  <>
                    Vas a abonar{" "}
                    <strong className="text-texto-primario">
                      {formateadorPrecio.format(resultado.monto_seña)}
                    </strong>{" "}
                    en efectivo. ¡Te esperamos!
                  </>
                ) : (
                  <>
                    Quedó pendiente de confirmar el abono de{" "}
                    <strong className="text-texto-primario">
                      {formateadorPrecio.format(resultado.monto_seña)}
                    </strong>{" "}
                    por {ETIQUETA_METODO_PAGO[metodoPago as MetodoPago]}. Mandá el comprobante para
                    confirmarlo.
                  </>
                )
              ) : (
                "Estos servicios no requieren abono. ¡Te esperamos!"
              )}
            </p>
            {urlWhatsappConfirmacion && (
              <a
                href={urlWhatsappConfirmacion}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-rosado py-3 text-sm font-semibold uppercase tracking-wide text-white transition-transform hover:-translate-y-0.5"
              >
                <MessageCircle className="h-4 w-4" />
                {requiereComprobante ? "Enviar comprobante por WhatsApp" : "Avisar por WhatsApp"}
              </a>
            )}
            <a
              href={urlConsulta ?? `/reserva/${resultado.token}`}
              className="mt-3 block w-full rounded-full border border-borde py-3 text-sm font-semibold text-texto-primario transition-colors hover:bg-fondo"
            >
              Consultar los detalles de mi reserva
            </a>
            <button
              type="button"
              onClick={alCerrar}
              className="mt-3 w-full py-2 text-sm text-texto-secundario"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3
                  id="titulo-reserva-combo"
                  className="truncate font-titulo text-xl font-semibold text-texto-primario"
                >
                  {servicios.length} servicios
                </h3>
                <p className="truncate text-sm text-texto-secundario">{listaServicios}</p>
                <p className="mt-0.5 text-sm font-semibold text-rosado-texto">
                  {servicios.some((s) => s.precio_desde) ? "Desde " : ""}
                  {formateadorPrecio.format(precioTotal)}
                </p>
              </div>
              <button
                type="button"
                onClick={alCerrar}
                aria-label="Cerrar"
                className="shrink-0 rounded-full p-1 text-texto-secundario transition-colors hover:bg-borde/50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-3 rounded-xl bg-dorado-suave px-3 py-2.5 text-xs text-texto-primario">
              Los {servicios.length} servicios se reservan a la misma hora — cada uno con su
              propia duración. Si necesitás gente distinta para cada uno, avisá y coordinamos.
            </div>

            <form onSubmit={alEnviar} className="flex flex-col gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-texto-primario">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rosado text-[11px] font-bold text-white">
                    1
                  </span>
                  Tus datos
                </p>
                <div className="mt-2 flex flex-col gap-3 pl-7">
                  <label className="text-sm text-texto-secundario">
                    Tu nombre
                    <CampoConIcono
                      icono={User}
                      required
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                    />
                  </label>
                  <label className="text-sm text-texto-secundario">
                    Teléfono (WhatsApp)
                    <CampoConIcono
                      icono={Phone}
                      required
                      type="tel"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                    />
                  </label>
                  <label className="text-sm text-texto-secundario">
                    <span className="flex items-center gap-1.5">
                      <MessageSquareText className="h-3.5 w-3.5" /> Notas para el negocio (opcional)
                    </span>
                    <textarea
                      value={notasClienta}
                      onChange={(e) => setNotasClienta(e.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-xl border border-borde bg-fondo px-4 py-2.5 text-sm text-texto-primario transition-colors focus:border-rosado focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {serviciosQueRequierenEleccion.length > 0 && (
                <div
                  ref={refProfesionales}
                  className={`rounded-xl transition-shadow ${
                    seccionConError === "profesionales"
                      ? "animar-aparecer ring-2 ring-alerta ring-offset-2"
                      : ""
                  }`}
                >
                  <p className="flex items-center gap-2 text-sm font-semibold text-texto-primario">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rosado text-[11px] font-bold text-white">
                      2
                    </span>
                    <User className="h-3.5 w-3.5 text-texto-secundario" /> ¿Quién atiende cada
                    servicio?
                  </p>
                  <div className="mt-2 flex flex-col gap-3 pl-7">
                    {serviciosQueRequierenEleccion.map(({ servicio, opciones }) => (
                      <div key={servicio.id}>
                        <p className="text-xs text-texto-secundario">{servicio.nombre}</p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {opciones.map((persona) => (
                            <button
                              key={persona.id}
                              type="button"
                              onClick={() => {
                                setEmpleadaPorServicio((actual) => ({
                                  ...actual,
                                  [servicio.id]: persona.id,
                                }));
                                setSeccionConError(null);
                              }}
                              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                empleadaPorServicio[servicio.id] === persona.id
                                  ? "border-rosado bg-rosado text-white"
                                  : "border-borde bg-fondo text-texto-primario hover:border-rosado"
                              }`}
                            >
                              {persona.nombre}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-texto-primario">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rosado text-[11px] font-bold text-white">
                    {serviciosQueRequierenEleccion.length > 0 ? 3 : 2}
                  </span>
                  Elegí el día
                </p>
                <div ref={refFecha} className="mt-2 pl-7">
                  <input
                    required
                    type="date"
                    aria-label="Elegí el día"
                    min={hoyISO()}
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full rounded-xl border border-borde bg-fondo px-4 py-2.5 text-texto-primario transition-colors focus:border-rosado focus:outline-none"
                  />
                </div>
              </div>

              <div
                ref={refHorario}
                className={`rounded-xl transition-shadow ${
                  seccionConError === "hora" ? "animar-aparecer ring-2 ring-alerta ring-offset-2" : ""
                }`}
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-texto-primario">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rosado text-[11px] font-bold text-white">
                    {serviciosQueRequierenEleccion.length > 0 ? 4 : 3}
                  </span>
                  <Clock className="h-3.5 w-3.5 text-texto-secundario" /> Elegí el horario
                </p>
                <div className="pl-7">
                  {faltaElegirProfesional ? (
                    <p className="mt-2 text-xs text-texto-secundario">
                      Elegí quién atiende cada servicio primero.
                    </p>
                  ) : cargandoHorarios ? (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-texto-secundario">
                      <Loader2 className="h-3 w-3 animate-spin" /> Consultando disponibilidad…
                    </p>
                  ) : errorHorarios ? (
                    <div role="alert" className="mt-2 rounded-xl bg-alerta-suave p-3 text-sm text-alerta">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        No pudimos consultar los horarios. No sabemos cuáles están libres.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIntentoHorarios((actual) => actual + 1)}
                        className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-alerta px-4 py-2 font-semibold"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reintentar
                      </button>
                    </div>
                  ) : horariosDisponibles.length === 0 ? (
                    <div
                      role="status"
                      className="mt-2 rounded-xl bg-alerta-suave p-3 text-sm text-alerta"
                    >
                      <p>No quedan turnos disponibles ese día. Prueba otra fecha o consulta al negocio.</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            refFecha.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            });
                            refFecha.current?.querySelector("input")?.focus();
                          }}
                          className="inline-flex min-h-10 items-center rounded-full border border-alerta px-4 py-2 font-semibold"
                        >
                          Elegir otra fecha
                        </button>
                        {urlWhatsappSinTurnos && (
                          <a
                            href={urlWhatsappSinTurnos}
                            className="inline-flex min-h-10 items-center rounded-full bg-alerta-boton px-4 py-2 font-semibold text-white"
                          >
                            Consultar por WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {horariosDisponibles.map((horaDisponible) => (
                        <button
                          key={horaDisponible}
                          type="button"
                          onClick={() => {
                            setHora(horaDisponible);
                            setSeccionConError(null);
                          }}
                          className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                            hora === horaDisponible
                              ? "border-rosado bg-rosado text-white"
                              : "border-borde bg-fondo text-texto-primario hover:border-rosado"
                          }`}
                        >
                          {horaDisponible}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div
                ref={refMetodoPago}
                className={`rounded-xl transition-shadow ${
                  seccionConError === "metodoPago" ? "animar-aparecer ring-2 ring-alerta ring-offset-2" : ""
                }`}
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-texto-primario">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rosado text-[11px] font-bold text-white">
                    {serviciosQueRequierenEleccion.length > 0 ? 5 : 4}
                  </span>
                  <Wallet className="h-3.5 w-3.5 text-texto-secundario" /> ¿Cómo vas a pagar?
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2 pl-7">
                  {METODOS_PAGO.map((metodo) => {
                    const Icono = ICONO_METODO_PAGO[metodo];
                    const clases = CLASES_METODO_PAGO[metodo];
                    const seleccionado = metodoPago === metodo;
                    return (
                      <button
                        key={metodo}
                        type="button"
                        onClick={() => {
                          setMetodoPago(metodo);
                          setSeccionConError(null);
                        }}
                        className={`flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 text-xs font-semibold transition-colors ${
                          seleccionado
                            ? `${clases.borde} ${clases.fondoSuave} ${clases.texto}`
                            : "border-borde bg-fondo text-texto-secundario hover:border-texto-secundario"
                        }`}
                      >
                        <Icono className="h-4 w-4" />
                        {ETIQUETA_METODO_PAGO[metodo]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="text-sm text-texto-secundario">
                Código promocional (opcional)
                <CampoConIcono
                  icono={Tag}
                  value={codigoPromocional}
                  onChange={(e) => setCodigoPromocional(e.target.value.toUpperCase())}
                  placeholder="Ej: VERANO2026"
                  className="uppercase"
                />
              </label>
              {validandoPromo && (
                <p className="flex items-center gap-1.5 text-xs text-texto-secundario">
                  <Loader2 className="h-3 w-3 animate-spin" /> Validando código…
                </p>
              )}
              {!validandoPromo && promoValidada && precioConDescuento !== null && (
                <p className="animar-aparecer flex items-center gap-1.5 text-xs font-semibold text-exito">
                  <CheckCircle2 className="h-3.5 w-3.5" /> ¡Código válido! Precio con descuento:{" "}
                  {formateadorPrecio.format(precioConDescuento)}
                </p>
              )}
              {!validandoPromo && promoInvalida && (
                <p className="animar-aparecer text-xs text-alerta">
                  Ese código no es válido o ya venció.
                </p>
              )}

              {politicaCancelacion && (
                <p className="flex items-start gap-1.5 rounded-xl bg-dorado-suave px-3 py-2.5 text-xs text-texto-primario">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-dorado" />
                  {politicaCancelacion}
                </p>
              )}

              {error && (
                <p className="animar-aparecer flex items-center gap-1.5 rounded-xl bg-alerta-suave px-3 py-2.5 text-sm font-semibold text-alerta">
                  <Info className="h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-rosado py-3 text-sm font-semibold uppercase tracking-wide text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                {enviando ? "Reservando…" : `Confirmar ${servicios.length} servicios`}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
