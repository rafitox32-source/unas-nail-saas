"use client";

import { useState, useRef } from "react";
import {
  X,
  UploadCloud,
  Sparkles,
  User,
  Phone,
  Calendar,
  CheckCircle2,
  Loader2,
  MessageCircle,
  AlertCircle,
  Image as ImageIcon,
  HelpCircle,
} from "lucide-react";
import { CampoConIcono } from "@/components/campo-con-icono";
import { useTrampaFoco } from "@/components/publico/use-trampa-foco";
import type { LargoUnas } from "@/lib/tipos";

interface OpcionLargo {
  valor: LargoUnas;
  etiqueta: string;
  descripcion: string;
}

const OPCIONES_LARGO: OpcionLargo[] = [
  { valor: "natural", etiqueta: "Natural", descripcion: "Sobre tu uña" },
  { valor: "cortas", etiqueta: "Cortas", descripcion: "Número 1-2" },
  { valor: "medianas", etiqueta: "Medianas", descripcion: "Número 3-4" },
  { valor: "largas", etiqueta: "Largas", descripcion: "Número 5-6" },
  { valor: "xl", etiqueta: "Extra XL", descripcion: "Número 7+" },
];

const OPCIONES_TECNICA = [
  "Soft Gel / Tips",
  "Acrílicas / Esculpidas",
  "Semipermanente / Nivelación",
  "Polygel",
  "Press-On Personalizadas",
  "No estoy segura / Asesórame",
];

export function ModalCotizarDiseno({
  idNegocio,
  nombreNegocio,
  urlWhatsappNegocio,
  alCerrar,
}: {
  idNegocio: string;
  nombreNegocio: string;
  urlWhatsappNegocio: string | null;
  alCerrar: () => void;
}) {
  const [fotoArchivo, setFotoArchivo] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [largoSeleccionado, setLargoSeleccionado] = useState<LargoUnas>("medianas");
  const [tecnicaSeleccionada, setTecnicaSeleccionada] = useState("Soft Gel / Tips");
  const [detallesDiseno, setDetallesDiseno] = useState("");
  const [fechaDeseada, setFechaDeseada] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviadoExito, setEnviadoExito] = useState(false);
  const inputArchivoRef = useRef<HTMLInputElement>(null);
  const refTarjetaModal = useRef<HTMLDivElement>(null);
  useTrampaFoco(refTarjetaModal, alCerrar);

  function manejarSeleccionArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith("image/")) {
      setError("Por favor seleccioná un archivo de imagen válido (JPG, PNG, WEBP).");
      return;
    }

    if (archivo.size > 10 * 1024 * 1024) {
      setError("La imagen es muy pesada. El tamaño máximo permitido es 10 MB.");
      return;
    }

    setError(null);
    setFotoArchivo(archivo);
    const url = URL.createObjectURL(archivo);
    setFotoPreview(url);
  }

  function quitarFoto() {
    setFotoArchivo(null);
    if (fotoPreview) {
      URL.revokeObjectURL(fotoPreview);
      setFotoPreview(null);
    }
    if (inputArchivoRef.current) {
      inputArchivoRef.current.value = "";
    }
  }

  async function manejarEnvio(e: React.FormEvent) {
    e.preventDefault();
    if (!fotoArchivo) {
      setError("Por favor subí o seleccioná una foto de referencia de tu diseño.");
      return;
    }
    if (!nombre.trim()) {
      setError("Ingresá tu nombre completo.");
      return;
    }
    if (!telefono.trim()) {
      setError("Ingresá tu número de WhatsApp para poder enviarte el presupuesto.");
      return;
    }

    setEnviando(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("idNegocio", idNegocio);
      formData.append("nombreClienta", nombre.trim());
      formData.append("telefonoClienta", telefono.trim());
      formData.append("largoUnas", largoSeleccionado);
      formData.append("tecnicaSugerida", tecnicaSeleccionada);
      formData.append("detallesDiseno", detallesDiseno.trim());
      formData.append("fechaDeseada", fechaDeseada);
      formData.append("foto", fotoArchivo);

      const respuesta = await fetch("/api/cotizaciones/crear", {
        method: "POST",
        body: formData,
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.ok) {
        throw new Error(datos.error || "No se pudo enviar la cotización. Intentá nuevamente.");
      }

      setEnviadoExito(true);
    } catch (err: unknown) {
      const mensaje = err instanceof Error ? err.message : "Error al enviar la solicitud.";
      setError(mensaje);
    } finally {
      setEnviando(false);
    }
  }

  // Generar link directo de WhatsApp para la clienta tras enviar la solicitud
  const linkWhatsappAviso = (() => {
    if (!urlWhatsappNegocio) return null;
    const soloDigitos = urlWhatsappNegocio.replace(/\D/g, "");
    if (!soloDigitos) return null;
    const mensaje = encodeURIComponent(
      `¡Hola ${nombreNegocio}! ✨ Acabo de enviar una foto de referencia para cotizar un diseño de uñas a nombre de ${nombre.trim()}. ¡Quedo atenta al precio! 💖`,
    );
    return `https://wa.me/${soloDigitos}?text=${mensaje}`;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
      <div
        ref={refTarjetaModal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-cotizar"
        tabIndex={-1}
        className="animar-aparecer relative my-8 w-full max-w-lg rounded-3xl border border-borde bg-superficie p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar modal de cotización"
          className="absolute right-4 top-4 rounded-full p-2 text-texto-secundario transition-colors hover:bg-fondo hover:text-texto-primario"
        >
          <X className="h-5 w-5" />
        </button>

        {enviadoExito ? (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-exito-suave text-exito shadow-sm">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <h3
              id="titulo-modal-cotizar"
              className="font-titulo mt-5 text-2xl font-semibold text-texto-primario"
            >
              ¡Solicitud enviada con éxito!
            </h3>

            <p className="mt-2 text-sm text-texto-secundario">
              Recibimos tu foto de referencia. <span className="font-medium text-texto-primario">{nombreNegocio}</span> revisará los detalles de tu diseño y te contactará a tu WhatsApp con el presupuesto exacto.
            </p>

            {fotoPreview && (
              <div className="mt-5 overflow-hidden rounded-2xl border border-borde bg-fondo p-1 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fotoPreview}
                  alt="Diseño enviado"
                  className="h-36 w-36 rounded-xl object-cover"
                />
              </div>
            )}

            <div className="mt-6 flex w-full flex-col gap-3">
              {linkWhatsappAviso && (
                <a
                  href={linkWhatsappAviso}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-semibold text-white shadow-md transition-transform hover:-translate-y-0.5"
                >
                  <MessageCircle className="h-4 w-4" />
                  Avisar por WhatsApp al salón
                </a>
              )}

              <button
                type="button"
                onClick={alCerrar}
                className="w-full rounded-full border border-borde py-3 text-sm font-medium text-texto-secundario transition-colors hover:bg-fondo hover:text-texto-primario"
              >
                Volver al catálogo
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rosado-suave text-rosado-texto">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="titulo-modal-cotizar"
                  className="font-titulo text-xl font-semibold text-texto-primario"
                >
                  Cotizá tu diseño de uñas
                </h3>
                <p className="text-xs text-texto-secundario">
                  Subí tu foto de referencia y te damos el precio exacto
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-2xl bg-alerta-suave p-3.5 text-xs font-medium text-alerta"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={manejarEnvio} className="mt-5 space-y-5">
              {/* 1. Subida de Foto */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-texto-primario">
                  1. Foto del diseño de referencia *
                </label>
                <p className="mt-0.5 text-xs text-texto-secundario">
                  Captura de pantalla de Pinterest, Instagram o foto de tu galería
                </p>

                <input
                  ref={inputArchivoRef}
                  type="file"
                  accept="image/*"
                  onChange={manejarSeleccionArchivo}
                  className="hidden"
                  id="input-foto-diseno"
                />

                {fotoPreview ? (
                  <div className="relative mt-2 overflow-hidden rounded-2xl border border-rosado/30 bg-fondo p-2">
                    <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-black/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={fotoPreview}
                        alt="Vista previa del diseño"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between px-1">
                      <span className="truncate text-xs font-medium text-texto-secundario">
                        {fotoArchivo?.name}
                      </span>
                      <button
                        type="button"
                        onClick={quitarFoto}
                        className="flex items-center gap-1 text-xs font-semibold text-alerta transition-colors hover:underline"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cambiar foto
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="input-foto-diseno"
                    className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-borde bg-fondo p-6 text-center transition-all hover:border-rosado hover:bg-rosado-suave/30"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-superficie shadow-xs">
                      <UploadCloud className="h-6 w-6 text-rosado-texto" />
                    </div>
                    <p className="mt-2 text-sm font-semibold text-texto-primario">
                      Tocá acá para elegir o tomar una foto
                    </p>
                    <p className="mt-1 text-xs text-texto-secundario">
                      Formatos JPG, PNG o WEBP (máx. 10 MB)
                    </p>
                  </label>
                )}
              </div>

              {/* 2. Largo deseado */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-texto-primario">
                  2. Largo de uñas deseado
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {OPCIONES_LARGO.map((opcion) => {
                    const seleccionado = largoSeleccionado === opcion.valor;
                    return (
                      <button
                        key={opcion.valor}
                        type="button"
                        onClick={() => setLargoSeleccionado(opcion.valor)}
                        className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                          seleccionado
                            ? "border-rosado bg-rosado-suave text-rosado-texto shadow-xs"
                            : "border-borde bg-fondo text-texto-secundario hover:border-rosado/40"
                        }`}
                      >
                        <span className="text-xs font-semibold text-texto-primario">
                          {opcion.etiqueta}
                        </span>
                        <span className="text-[10px] text-texto-secundario">
                          {opcion.descripcion}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Técnica preferida */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-texto-primario">
                  3. Técnica o estructura preferida
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {OPCIONES_TECNICA.map((tecnica) => {
                    const seleccionada = tecnicaSeleccionada === tecnica;
                    return (
                      <button
                        key={tecnica}
                        type="button"
                        onClick={() => setTecnicaSeleccionada(tecnica)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                          seleccionada
                            ? "bg-rosado text-white shadow-xs"
                            : "border border-borde bg-fondo text-texto-secundario hover:text-texto-primario"
                        }`}
                      >
                        {tecnica}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Detalles adicionales */}
              <div>
                <label
                  htmlFor="detalles-cotizacion"
                  className="block text-xs font-semibold uppercase tracking-wider text-texto-primario"
                >
                  4. Detalles especiales (opcional)
                </label>
                <textarea
                  id="detalles-cotizacion"
                  rows={2}
                  value={detallesDiseno}
                  onChange={(e) => setDetallesDiseno(e.target.value)}
                  placeholder="Ej: Me gustaría con acabado mate, cristales en dedos anulares, efecto aura o degradé..."
                  className="mt-1.5 w-full rounded-2xl border border-borde bg-fondo p-3 text-xs text-texto-primario placeholder:text-texto-secundario/60 focus:border-rosado focus:outline-none"
                />
              </div>

              {/* 5. Datos de Contacto */}
              <div className="border-t border-borde pt-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-texto-primario">
                  5. ¿A dónde te enviamos el presupuesto?
                </label>

                <div className="mt-3 space-y-3">
                  <label className="block text-xs font-medium text-texto-secundario">
                    Tu nombre completo *
                    <CampoConIcono
                      icono={User}
                      type="text"
                      name="nombre"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej: Sofia Gómez"
                      required
                    />
                  </label>

                  <label className="block text-xs font-medium text-texto-secundario">
                    Tu número de WhatsApp *
                    <CampoConIcono
                      icono={Phone}
                      type="tel"
                      name="telefono"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      placeholder="Ej: 987 654 321"
                      required
                    />
                  </label>

                  <div>
                    <label
                      htmlFor="fecha-deseada-cotizacion"
                      className="block text-xs font-medium text-texto-secundario"
                    >
                      Fecha estimada en que te gustaría tu cita (opcional)
                    </label>
                    <div className="relative mt-1">
                      <input
                        type="date"
                        id="fecha-deseada-cotizacion"
                        aria-label="Fecha estimada en que te gustaría tu cita"
                        value={fechaDeseada}
                        onChange={(e) => setFechaDeseada(e.target.value)}
                        className="w-full rounded-2xl border border-borde bg-fondo px-3.5 py-2.5 text-xs text-texto-primario focus:border-rosado focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={enviando}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-rosado py-3.5 text-sm font-semibold uppercase tracking-wider text-white shadow-[0_6px_20px_rgba(147,80,96,0.35)] transition-all hover:-translate-y-0.5 disabled:opacity-50"
                >
                  {enviando ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Enviando diseño...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Enviar para cotizar
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
