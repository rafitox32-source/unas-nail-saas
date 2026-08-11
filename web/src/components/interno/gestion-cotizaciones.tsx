"use client";

import { useState } from "react";
import {
  Sparkles,
  Phone,
  Calendar,
  MessageCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  Search,
  Tag,
  Loader2,
  DollarSign,
  FileText,
  BadgeCheck,
  ZoomIn,
} from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/cliente";
import { formateadorPrecio } from "@/lib/formato";
import type { CotizacionDiseno, EstadoCotizacion } from "@/lib/tipos";

const formateadorFecha = new Intl.DateTimeFormat("es-AR", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const ESTILOS_ESTADO: Record<EstadoCotizacion, { badge: string; texto: string; icono: typeof Clock }> = {
  pendiente: {
    badge: "bg-alerta-suave text-alerta",
    texto: "Pendiente de precio",
    icono: Clock,
  },
  cotizada: {
    badge: "bg-dorado-suave text-dorado",
    texto: "Cotizada / Enviada",
    icono: CheckCircle2,
  },
  agendada: {
    badge: "bg-exito-suave text-exito",
    texto: "Cita agendada",
    icono: BadgeCheck,
  },
  rechazada: {
    badge: "bg-borde text-texto-secundario",
    texto: "Descartada",
    icono: XCircle,
  },
};

type FiltroCotizacion = "pendiente" | "cotizada" | "agendada" | "todas";

export function GestionCotizaciones({
  idNegocio,
  nombreNegocio,
  slugPublico,
  cotizacionesIniciales,
}: {
  idNegocio: string;
  nombreNegocio: string;
  slugPublico: string | null;
  cotizacionesIniciales: CotizacionDiseno[];
}) {
  const [cotizaciones, setCotizaciones] = useState<CotizacionDiseno[]>(cotizacionesIniciales);
  const [filtroEstado, setFiltroEstado] = useState<FiltroCotizacion>("pendiente");
  const [busqueda, setBusqueda] = useState("");
  const [fotoModal, setFotoModal] = useState<string | null>(null);

  // Estados de edición por tarjeta
  const [guardandoId, setGuardandoId] = useState<string | null>(null);
  const [mensajeExitoId, setMensajeExitoId] = useState<string | null>(null);

  // Formulario local de cotización
  const [valoresCotizacion, setValoresCotizacion] = useState<
    Record<
      string,
      {
        precio: string;
        duracion: string;
        abono: string;
        notas: string;
      }
    >
  >(() => {
    const mapa: Record<string, { precio: string; duracion: string; abono: string; notas: string }> = {};
    for (const c of cotizacionesIniciales) {
      mapa[c.id] = {
        precio: c.precio_estimado ? String(c.precio_estimado) : "",
        duracion: c.duracion_estimada_minutos ? String(c.duracion_estimada_minutos) : "90",
        abono: c.monto_seña_sugerido ? String(c.monto_seña_sugerido) : "20",
        notas: c.notas_negocio || "",
      };
    }
    return mapa;
  });

  const conteoPendientes = cotizaciones.filter((c) => c.estado === "pendiente").length;
  const conteoCotizadas = cotizaciones.filter((c) => c.estado === "cotizada").length;
  const conteoAgendadas = cotizaciones.filter((c) => c.estado === "agendada").length;

  const cotizacionesFiltradas = cotizaciones.filter((c) => {
    // Filtro de estado
    if (filtroEstado === "pendiente" && c.estado !== "pendiente") return false;
    if (filtroEstado === "cotizada" && c.estado !== "cotizada") return false;
    if (filtroEstado === "agendada" && c.estado !== "agendada") return false;

    // Filtro de búsqueda
    if (busqueda.trim()) {
      const q = busqueda.toLowerCase();
      const coincideNombre = c.nombre_clienta.toLowerCase().includes(q);
      const coincideTelefono = c.telefono_clienta.includes(q);
      const coincideDetalles = c.detalles_diseno?.toLowerCase().includes(q);
      return coincideNombre || coincideTelefono || coincideDetalles;
    }
    return true;
  });

  async function guardarCotizacion(id: string, nuevoEstado: EstadoCotizacion = "cotizada") {
    const valores = valoresCotizacion[id] || { precio: "", duracion: "90", abono: "20", notas: "" };
    const precioNum = parseFloat(valores.precio);

    if (isNaN(precioNum) || precioNum <= 0) {
      alert("Por favor ingresá un precio estimado válido.");
      return;
    }

    setGuardandoId(id);
    const supabase = crearClienteNavegador();

    const actualizacion = {
      precio_estimado: precioNum,
      duracion_estimada_minutos: parseInt(valores.duracion) || null,
      monto_seña_sugerido: parseFloat(valores.abono) || null,
      notas_negocio: valores.notas.trim() || null,
      estado: nuevoEstado,
      respondido_en: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("cotizaciones_diseno")
      .update(actualizacion)
      .eq("id", id);

    setGuardandoId(null);

    if (error) {
      alert("No se pudo guardar la cotización: " + error.message);
      return;
    }

    setCotizaciones((actual) =>
      actual.map((c) => (c.id === id ? { ...c, ...actualizacion } : c)),
    );

    setMensajeExitoId(id);
    setTimeout(() => {
      setMensajeExitoId(null);
    }, 2500);
  }

  async function cambiarEstadoRapido(id: string, estado: EstadoCotizacion) {
    const supabase = crearClienteNavegador();
    const { error } = await supabase
      .from("cotizaciones_diseno")
      .update({ estado })
      .eq("id", id);

    if (!error) {
      setCotizaciones((actual) =>
        actual.map((c) => (c.id === id ? { ...c, estado } : c)),
      );
    }
  }

  function generarMensajeWhatsApp(cotizacion: CotizacionDiseno) {
    const valores = valoresCotizacion[cotizacion.id] || {
      precio: cotizacion.precio_estimado ? String(cotizacion.precio_estimado) : "",
      duracion: cotizacion.duracion_estimada_minutos ? String(cotizacion.duracion_estimada_minutos) : "90",
      abono: cotizacion.monto_seña_sugerido ? String(cotizacion.monto_seña_sugerido) : "20",
      notas: cotizacion.notas_negocio || "",
    };

    const soloDigitos = cotizacion.telefono_clienta.replace(/\D/g, "");
    const precioTexto = valores.precio ? `S/ ${valores.precio}` : "S/ --";
    const duracionTexto = valores.duracion ? `${valores.duracion} min` : "90 min";
    const abonoTexto = valores.abono ? `S/ ${valores.abono}` : "S/ 20";
    const urlPublica = typeof window !== "undefined" && slugPublico ? `${window.location.origin}/${slugPublico}` : "";

    let texto = `¡Hola ${cotizacion.nombre_clienta}! ✨ En *${nombreNegocio}* ya revisamos la foto de referencia que nos enviaste para cotizar tu diseño de uñas 💅\n\n`;
    texto += `📌 *Presupuesto estimado:* ${precioTexto}\n`;
    texto += `⏱️ *Duración estimada:* ${duracionTexto}\n`;
    if (parseFloat(valores.abono) > 0) {
      texto += `💳 *Abono para apartar turno:* ${abonoTexto}\n`;
    }
    if (valores.notas.trim()) {
      texto += `📝 *Detalles:* ${valores.notas.trim()}\n`;
    }
    texto += `\n¿Te gustaría que te reservemos un turno? ${urlPublica ? `Podés ver los horarios disponibles y reservar acá:\n${urlPublica}` : ""}\n\n¡Quedamos atentas! 💖`;

    return `https://wa.me/${soloDigitos}?text=${encodeURIComponent(texto)}`;
  }

  return (
    <div className="space-y-6">
      {/* Encabezado y buscador */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-titulo text-2xl font-semibold text-texto-primario">
            Cotizaciones de Diseños
          </h2>
          <p className="text-xs text-texto-secundario">
            Solicitudes de clientas que subieron su foto de referencia desde el QR
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-texto-secundario" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o cel..."
            className="w-full rounded-full border border-borde bg-superficie py-2 pl-9 pr-4 text-xs text-texto-primario placeholder:text-texto-secundario focus:border-rosado focus:outline-none"
          />
        </div>
      </div>

      {/* Pestañas de filtro */}
      <div className="flex flex-wrap items-center gap-2 border-b border-borde pb-3">
        <button
          type="button"
          onClick={() => setFiltroEstado("pendiente")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
            filtroEstado === "pendiente"
              ? "bg-rosado text-white shadow-xs"
              : "bg-superficie text-texto-secundario hover:text-texto-primario"
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Pendientes
          {conteoPendientes > 0 && (
            <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.2 text-[10px] text-white">
              {conteoPendientes}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setFiltroEstado("cotizada")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
            filtroEstado === "cotizada"
              ? "bg-rosado text-white shadow-xs"
              : "bg-superficie text-texto-secundario hover:text-texto-primario"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Cotizadas
          {conteoCotizadas > 0 && (
            <span className="ml-1 rounded-full bg-borde px-1.5 py-0.2 text-[10px] text-texto-secundario">
              {conteoCotizadas}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setFiltroEstado("agendada")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
            filtroEstado === "agendada"
              ? "bg-rosado text-white shadow-xs"
              : "bg-superficie text-texto-secundario hover:text-texto-primario"
          }`}
        >
          <BadgeCheck className="h-3.5 w-3.5" />
          Agendadas
          {conteoAgendadas > 0 && (
            <span className="ml-1 rounded-full bg-borde px-1.5 py-0.2 text-[10px] text-texto-secundario">
              {conteoAgendadas}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setFiltroEstado("todas")}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
            filtroEstado === "todas"
              ? "bg-rosado text-white shadow-xs"
              : "bg-superficie text-texto-secundario hover:text-texto-primario"
          }`}
        >
          Todas ({cotizaciones.length})
        </button>
      </div>

      {/* Lista de Cotizaciones */}
      {cotizacionesFiltradas.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-borde bg-superficie py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rosado-suave text-rosado-texto">
            <Sparkles className="h-7 w-7" />
          </div>
          <h3 className="font-titulo mt-4 text-lg font-semibold text-texto-primario">
            No hay cotizaciones en esta sección
          </h3>
          <p className="mt-1 max-w-sm text-xs text-texto-secundario">
            Cuando las clientas escaneen tu QR y suban fotos de diseños que les gusten, aparecerán acá para que les envíes el precio.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {cotizacionesFiltradas.map((cotizacion) => {
            const estadoInfo = ESTILOS_ESTADO[cotizacion.estado];
            const IconoEstado = estadoInfo.icono;
            const valores = valoresCotizacion[cotizacion.id] || {
              precio: "",
              duracion: "90",
              abono: "20",
              notas: "",
            };
            const estaGuardando = guardandoId === cotizacion.id;
            const tieneExito = mensajeExitoId === cotizacion.id;

            return (
              <div
                key={cotizacion.id}
                className="overflow-hidden rounded-3xl border border-borde bg-superficie shadow-sm transition-all hover:shadow-md"
              >
                {/* Header de la tarjeta */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borde/70 bg-fondo/50 px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="font-titulo text-base font-semibold text-texto-primario">
                      {cotizacion.nombre_clienta}
                    </span>
                    <a
                      href={`https://wa.me/${cotizacion.telefono_clienta.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs font-semibold text-[#25D366] transition-colors hover:underline"
                    >
                      <Phone className="h-3 w-3" />
                      {cotizacion.telefono_clienta}
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-texto-secundario">
                      {formateadorFecha.format(new Date(cotizacion.creado_en))}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${estadoInfo.badge}`}
                    >
                      <IconoEstado className="h-3 w-3" />
                      {estadoInfo.texto}
                    </span>
                  </div>
                </div>

                {/* Contenido principal */}
                <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-12 md:p-6">
                  {/* Foto de Referencia con visor Zoom */}
                  <div className="md:col-span-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-texto-secundario">
                      Foto de referencia
                    </p>
                    <div
                      onClick={() => setFotoModal(cotizacion.url_foto_referencia)}
                      className="group relative mt-2 aspect-square w-full cursor-pointer overflow-hidden rounded-2xl border border-borde bg-fondo"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cotizacion.url_foto_referencia}
                        alt={`Diseño solicitado por ${cotizacion.nombre_clienta}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-black shadow-md">
                          <ZoomIn className="h-3.5 w-3.5" />
                          Ampliar foto
                        </span>
                      </div>
                    </div>

                    {/* Tags informativos */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {cotizacion.largo_unas && (
                        <span className="rounded-md border border-borde bg-fondo px-2 py-0.5 text-[11px] font-medium text-texto-secundario">
                          Largo: <strong className="text-texto-primario capitalize">{cotizacion.largo_unas}</strong>
                        </span>
                      )}
                      {cotizacion.tecnica_sugerida && (
                        <span className="rounded-md border border-borde bg-fondo px-2 py-0.5 text-[11px] font-medium text-texto-secundario">
                          Técnica: <strong className="text-texto-primario">{cotizacion.tecnica_sugerida}</strong>
                        </span>
                      )}
                      {cotizacion.fecha_deseada && (
                        <span className="rounded-md border border-borde bg-fondo px-2 py-0.5 text-[11px] font-medium text-texto-secundario">
                          Fecha pref: <strong className="text-texto-primario">{cotizacion.fecha_deseada}</strong>
                        </span>
                      )}
                    </div>

                    {cotizacion.detalles_diseno && (
                      <div className="mt-3 rounded-xl border border-borde bg-fondo/60 p-2.5 text-xs text-texto-secundario">
                        <span className="font-semibold text-texto-primario">Detalles de la clienta: </span>
                        {cotizacion.detalles_diseno}
                      </div>
                    )}
                  </div>

                  {/* Panel de Cotización y Envío de Precio */}
                  <div className="flex flex-col justify-between md:col-span-8">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-borde pb-2">
                        <h4 className="font-titulo text-sm font-semibold text-texto-primario">
                          Asignar Presupuesto del Diseño
                        </h4>
                        {cotizacion.precio_estimado && (
                          <span className="text-xs font-semibold text-rosado-texto">
                            Precio actual: {formateadorPrecio.format(cotizacion.precio_estimado)}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="block text-[11px] font-semibold uppercase tracking-wider text-texto-primario">
                            Precio estimado (S/) *
                          </label>
                          <div className="relative mt-1">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-texto-secundario">
                              S/
                            </span>
                            <input
                              type="number"
                              step="0.5"
                              placeholder="75.00"
                              value={valores.precio}
                              onChange={(e) =>
                                setValoresCotizacion((prev) => ({
                                  ...prev,
                                  [cotizacion.id]: {
                                    ...valores,
                                    precio: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-xl border border-borde bg-fondo py-2 pl-8 pr-3 text-xs font-semibold text-texto-primario focus:border-rosado focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold uppercase tracking-wider text-texto-primario">
                            Duración aprox (min)
                          </label>
                          <div className="relative mt-1">
                            <input
                              type="number"
                              step="5"
                              placeholder="90"
                              value={valores.duracion}
                              onChange={(e) =>
                                setValoresCotizacion((prev) => ({
                                  ...prev,
                                  [cotizacion.id]: {
                                    ...valores,
                                    duracion: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-xl border border-borde bg-fondo px-3 py-2 text-xs text-texto-primario focus:border-rosado focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold uppercase tracking-wider text-texto-primario">
                            Abono para reservar (S/)
                          </label>
                          <div className="relative mt-1">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-texto-secundario">
                              S/
                            </span>
                            <input
                              type="number"
                              step="0.5"
                              placeholder="20.00"
                              value={valores.abono}
                              onChange={(e) =>
                                setValoresCotizacion((prev) => ({
                                  ...prev,
                                  [cotizacion.id]: {
                                    ...valores,
                                    abono: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-xl border border-borde bg-fondo py-2 pl-8 pr-3 text-xs text-texto-primario focus:border-rosado focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-texto-primario">
                          Notas / Asesoría para la clienta (se incluye en el WhatsApp)
                        </label>
                        <input
                          type="text"
                          placeholder="Ej: Incluye manicura rusa + 2 uñas encapsuladas con cristales..."
                          value={valores.notas}
                          onChange={(e) =>
                            setValoresCotizacion((prev) => ({
                              ...prev,
                              [cotizacion.id]: {
                                ...valores,
                                notas: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-borde bg-fondo px-3 py-2 text-xs text-texto-primario focus:border-rosado focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-borde pt-4">
                      <div className="flex items-center gap-2">
                        {cotizacion.estado !== "agendada" && (
                          <button
                            type="button"
                            onClick={() => cambiarEstadoRapido(cotizacion.id, "agendada")}
                            className="rounded-full border border-exito/40 bg-exito-suave px-3.5 py-1.5 text-xs font-semibold text-exito transition-colors hover:bg-exito hover:text-white"
                          >
                            ✓ Marcar como Agendada
                          </button>
                        )}

                        {cotizacion.estado !== "rechazada" && (
                          <button
                            type="button"
                            onClick={() => cambiarEstadoRapido(cotizacion.id, "rechazada")}
                            className="rounded-full border border-borde px-3 py-1.5 text-xs font-medium text-texto-secundario transition-colors hover:bg-fondo hover:text-alerta"
                          >
                            Descartar
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={estaGuardando}
                          onClick={() => guardarCotizacion(cotizacion.id, "cotizada")}
                          className="rounded-full border border-borde bg-fondo px-4 py-2 text-xs font-semibold text-texto-primario shadow-xs transition-colors hover:bg-superficie"
                        >
                          {estaGuardando ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : tieneExito ? (
                            "✓ Guardado"
                          ) : (
                            "Guardar precio"
                          )}
                        </button>

                        <a
                          href={generarMensajeWhatsApp(cotizacion)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            if (cotizacion.estado === "pendiente") {
                              guardarCotizacion(cotizacion.id, "cotizada");
                            }
                          }}
                          className="flex items-center gap-1.5 rounded-full bg-[#25D366] px-5 py-2 text-xs font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Enviar presupuesto por WhatsApp →
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Foto Ampliada (Lightbox) */}
      {fotoModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setFotoModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-3xl bg-black p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFotoModal(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fotoModal}
              alt="Foto de referencia en alta resolución"
              className="max-h-[85vh] w-auto max-w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
