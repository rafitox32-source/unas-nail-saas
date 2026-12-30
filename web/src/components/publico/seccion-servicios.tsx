"use client";

import { useState } from "react";
import { Sparkles, Scissors, Eye, Shirt, CakeSlice, ImagePlus, Wand2, Search, X } from "lucide-react";
import { IconoPosteBarbero } from "@/components/iconos-barberia";
import { IconoDiente } from "@/components/icono-diente";
import { TarjetaServicio } from "@/components/publico/tarjeta-servicio";
import { ModalReserva } from "@/components/publico/modal-reserva";
import { ModalReservaCombo } from "@/components/publico/modal-reserva-combo";
import { ModalCotizarDiseno } from "@/components/publico/modal-cotizar-diseno";
import { formateadorPrecio } from "@/lib/formato";
import type { DatosPagoNegocio } from "@/lib/instrucciones-pago";
import type { HorarioAtencion, Servicio, Personal, CategoriaServicio } from "@/lib/tipos";


const ORDEN_CATEGORIAS: CategoriaServicio[] = [
  "cabello",
  "barberia",
  "pestañas",
  "uñas",
  "costura",
  "postres",
  "odontologia",
  "otro",
];

const ETIQUETA_CATEGORIA: Record<CategoriaServicio, string> = {
  cabello: "Cabello",
  barberia: "Barbería",
  pestañas: "Pestañas",
  uñas: "Uñas",
  costura: "Costura",
  postres: "Postres",
  odontologia: "Odontología",
  otro: "Otros servicios",
};

const ICONO_CATEGORIA: Record<CategoriaServicio, React.ComponentType<{ className?: string }>> = {
  cabello: Scissors,
  barberia: IconoPosteBarbero,
  pestañas: Eye,
  uñas: Sparkles,
  costura: Shirt,
  postres: CakeSlice,
  odontologia: IconoDiente,
  otro: Sparkles,
};

export function SeccionServicios({
  servicios,
  personal,
  idNegocio,
  nombreNegocio,
  horarioAtencion,
  datosPago,
  urlWhatsapp,
  politicaCancelacion,
}: {
  servicios: Servicio[];
  personal: Personal[];
  idNegocio: string;
  nombreNegocio: string;
  horarioAtencion: HorarioAtencion;
  datosPago: DatosPagoNegocio;
  urlWhatsapp: string | null;
  politicaCancelacion: string | null;
}) {
  const [servicioSeleccionado, setServicioSeleccionado] = useState<Servicio | null>(null);
  const [idsCombo, setIdsCombo] = useState<string[]>([]);
  const [comboAbierto, setComboAbierto] = useState(false);
  const [cotizarAbierto, setCotizarAbierto] = useState(false);

  const [categoriaActiva, setCategoriaActiva] = useState<CategoriaServicio | "todas">("todas");
  const [busqueda, setBusqueda] = useState("");

  function nombreDe(idsEmpleados: string[]) {
    if (idsEmpleados.length !== 1) return null;
    return personal.find((p) => p.id === idsEmpleados[0])?.nombre ?? null;
  }

  function alternarCombo(idServicio: string) {
    setIdsCombo((actual) =>
      actual.includes(idServicio) ? actual.filter((id) => id !== idServicio) : [...actual, idServicio],
    );
  }

  const serviciosCombo = servicios.filter((s) => idsCombo.includes(s.id));
  const totalCombo = serviciosCombo.reduce((suma, s) => suma + s.precio, 0);

  const categoriasPresentes = ORDEN_CATEGORIAS.filter((cat) =>
    servicios.some((s) => s.categoria === cat),
  );
  const tieneMultiplesCategorias = categoriasPresentes.length > 1;

  // Filtrado reactivo por categoría y buscador
  const serviciosFiltrados = servicios.filter((s) => {
    if (categoriaActiva !== "todas" && s.categoria !== categoriaActiva) {
      return false;
    }
    if (busqueda.trim()) {
      const q = busqueda.toLowerCase();
      const coincideNombre = s.nombre.toLowerCase().includes(q);
      const coincideDesc = s.descripcion?.toLowerCase().includes(q);
      return coincideNombre || coincideDesc;
    }
    return true;
  });

  function grilla(listaServicios: Servicio[]) {
    return (
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {listaServicios.map((servicio) => (
          <TarjetaServicio
            key={servicio.id}
            servicio={servicio}
            nombreEmpleado={nombreDe(servicio.ids_empleados)}
            onReservar={() => setServicioSeleccionado(servicio)}
            seleccionado={idsCombo.includes(servicio.id)}
            onAlternarSeleccion={() => alternarCombo(servicio.id)}
          />
        ))}
      </div>
    );
  }

  return (
    <section id="servicios" className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="font-titulo text-center text-3xl font-semibold text-texto-primario">
        Nuestros servicios
      </h2>

      {/* Banner / Card destacada para cotizar diseño personalizado al inicio */}
      <div id="cotizar-diseno" className="mt-8 overflow-hidden rounded-3xl border border-rosado/40 bg-gradient-to-br from-rosado-suave/80 via-superficie to-fondo p-6 shadow-md transition-all sm:p-8">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-rosado text-white shadow-[0_4px_14px_rgba(147,80,96,0.35)]">
              <ImagePlus className="h-7 w-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rosado-suave px-3 py-0.5 text-xs font-semibold text-rosado-texto">
                <Wand2 className="h-3.5 w-3.5" />
                ¿Tenés tu propio diseño en mente?
              </div>
              <h3 className="font-titulo mt-1.5 text-xl font-semibold text-texto-primario sm:text-2xl">
                Cotizá tu diseño personalizado
              </h3>
              <p className="mt-1 max-w-lg text-xs text-texto-secundario sm:text-sm">
                Subí tu foto de referencia de Instagram, Pinterest o tu galería y te pasamos el presupuesto exacto al instante.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCotizarAbierto(true)}
            className="flex shrink-0 items-center gap-2 rounded-full bg-rosado px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_6px_16px_rgba(147,80,96,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(147,80,96,0.45)]"
          >
            <Sparkles className="h-4 w-4" />
            Cotizar mi diseño ✨
          </button>
        </div>
      </div>

      {/* Buscador y Filtros por Categoría */}
      {servicios.length > 0 && (
        <div className="mt-10 space-y-4">
          {/* Buscador en vivo */}
          <div className="relative mx-auto max-w-md">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-texto-secundario" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar servicio (ej: polygel, pestañas, corte...)"
              className="w-full rounded-full border border-borde bg-superficie py-3 pl-11 pr-10 text-xs text-texto-primario shadow-xs placeholder:text-texto-secundario focus:border-rosado focus:outline-none"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-texto-secundario hover:text-texto-primario"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Pestañas de categorías */}
          {tieneMultiplesCategorias && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto pb-2 pt-1">
              <button
                type="button"
                onClick={() => setCategoriaActiva("todas")}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  categoriaActiva === "todas"
                    ? "bg-rosado text-white shadow-xs"
                    : "border border-borde bg-superficie text-texto-secundario hover:text-texto-primario"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Todos
                <span className="ml-0.5 rounded-full bg-white/20 px-1.5 py-0.2 text-[10px]">
                  {servicios.length}
                </span>
              </button>

              {categoriasPresentes.map((cat) => {
                const Icono = ICONO_CATEGORIA[cat];
                const cantidad = servicios.filter((s) => s.categoria === cat).length;
                const activa = categoriaActiva === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoriaActiva(cat)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                      activa
                        ? "bg-rosado text-white shadow-xs"
                        : "border border-borde bg-superficie text-texto-secundario hover:text-texto-primario"
                    }`}
                  >
                    <Icono className="h-3.5 w-3.5" />
                    {ETIQUETA_CATEGORIA[cat]}
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] ${
                        activa ? "bg-white/20 text-white" : "bg-borde text-texto-secundario"
                      }`}
                    >
                      {cantidad}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Renderizado de Servicios */}
      {servicios.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-2 text-center">
          <Sparkles className="h-7 w-7 text-texto-secundario" strokeWidth={1.5} />
          <p className="text-sm text-texto-secundario">Todavía no hay servicios cargados.</p>
        </div>
      ) : serviciosFiltrados.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-borde bg-superficie p-8 text-center">
          <Sparkles className="h-6 w-6 text-texto-secundario" />
          <p className="mt-2 text-sm font-semibold text-texto-primario">
            No se encontraron servicios con &ldquo;{busqueda}&rdquo;
          </p>
          <p className="mt-1 text-xs text-texto-secundario">
            Probá buscando otra palabra o elegí una categoría diferente.
          </p>
          <button
            type="button"
            onClick={() => {
              setBusqueda("");
              setCategoriaActiva("todas");
            }}
            className="mt-4 rounded-full border border-borde bg-fondo px-4 py-1.5 text-xs font-semibold text-texto-secundario hover:text-texto-primario"
          >
            Ver todos los servicios
          </button>
        </div>
      ) : categoriaActiva === "todas" && tieneMultiplesCategorias && !busqueda.trim() ? (
        categoriasPresentes.map((categoria) => {
          const IconoCategoria = ICONO_CATEGORIA[categoria];
          const serviciosDeCat = serviciosFiltrados.filter((s) => s.categoria === categoria);
          if (serviciosDeCat.length === 0) return null;

          return (
            <div key={categoria} className="mt-12 first:mt-8">
              <h3 className="flex items-center justify-center gap-2 text-center text-xl font-semibold text-texto-primario">
                <IconoCategoria className="h-5 w-5 text-rosado-texto" />
                {ETIQUETA_CATEGORIA[categoria]}
              </h3>
              {grilla(serviciosDeCat)}
            </div>
          );
        })
      ) : (
        grilla(serviciosFiltrados)
      )}

      {cotizarAbierto && (
        <ModalCotizarDiseno
          idNegocio={idNegocio}
          nombreNegocio={nombreNegocio}
          urlWhatsappNegocio={urlWhatsapp}
          alCerrar={() => setCotizarAbierto(false)}
        />
      )}

      {servicioSeleccionado && (
        <ModalReserva
          servicio={servicioSeleccionado}
          personal={personal}
          idNegocio={idNegocio}
          nombreNegocio={nombreNegocio}
          horarioAtencion={horarioAtencion}
          datosPago={datosPago}
          urlWhatsapp={urlWhatsapp}
          politicaCancelacion={politicaCancelacion}
          alCerrar={() => setServicioSeleccionado(null)}
        />
      )}

      {idsCombo.length > 0 && !comboAbierto && (
        <div className="animar-aparecer fixed inset-x-0 bottom-0 z-[90] flex items-center justify-between gap-3 border-t border-borde bg-superficie px-5 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.12)]">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-texto-primario">
              {idsCombo.length} servicio{idsCombo.length === 1 ? "" : "s"} seleccionado
              {idsCombo.length === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-texto-secundario">{formateadorPrecio.format(totalCombo)}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIdsCombo([])}
              className="text-xs font-semibold text-texto-secundario"
            >
              Quitar
            </button>
            <button
              type="button"
              onClick={() => {
                if (serviciosCombo.length === 1) {
                  setServicioSeleccionado(serviciosCombo[0]);
                  setIdsCombo([]);
                } else {
                  setComboAbierto(true);
                }
              }}
              className="rounded-full bg-rosado px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-[0_6px_16px_rgba(147,80,96,0.4)]"
            >
              Reservar
            </button>
          </div>
        </div>
      )}

      {comboAbierto && serviciosCombo.length > 1 && (
        <ModalReservaCombo
          servicios={serviciosCombo}
          personal={personal}
          idNegocio={idNegocio}
          nombreNegocio={nombreNegocio}
          horarioAtencion={horarioAtencion}
          datosPago={datosPago}
          urlWhatsapp={urlWhatsapp}
          politicaCancelacion={politicaCancelacion}
          alCerrar={() => {
            setComboAbierto(false);
            setIdsCombo([]);
          }}
        />
      )}
    </section>
  );

}
