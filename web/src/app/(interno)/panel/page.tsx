import Link from "next/link";
import { Users, CalendarClock, PackageOpen, ExternalLink, ShieldCheck, Palette } from "lucide-react";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { ConfiguracionNegocio } from "@/components/interno/configuracion-negocio";
import { ReportesIngresos } from "@/components/interno/reportes-ingresos";
import { TourBienvenida } from "@/components/interno/tour-bienvenida";
import { BotonInstalarApp } from "@/components/interno/boton-instalar-app";
import { EnlacePublico } from "@/components/interno/enlace-publico";
import type { Negocio, CitaReporte, Personal } from "@/lib/tipos";

export default async function PaginaPanel() {
  const supabase = await crearClienteServidor();
  const {
    data: { user: usuario },
  } = await supabase.auth.getUser();

  const { data: negocio } = await supabase
    .from("usuarios_negocios")
    .select(
      "id, nombre_negocio, nombre_completo, telefono, biografia, color_marca, slug_publico, url_avatar, politica_cancelacion, url_instagram, url_tiktok, url_facebook, yape_numero, plin_numero, titular_pago, instrucciones_efectivo, es_admin, tour_completado",
    )
    .eq("id", usuario!.id)
    .maybeSingle<Negocio & { es_admin: boolean; tour_completado: boolean }>();

  const { count: pendientesDeAprobar } = negocio?.es_admin
    ? await supabase
        .from("usuarios_negocios")
        .select("id", { count: "exact", head: true })
        .eq("estado_cuenta", "pendiente")
    : { count: 0 };

  const seisMesesAtras = new Date();
  seisMesesAtras.setMonth(seisMesesAtras.getMonth() - 5);
  seisMesesAtras.setDate(1);
  seisMesesAtras.setHours(0, 0, 0, 0);

  const [
    { count: totalClientas },
    { count: proximasCitas },
    { count: cotizacionesPendientes },
    { data: insumos },
    { data: citasCompletadas },
    { data: personal },
  ] = await Promise.all([
    supabase.from("clientas").select("id", { count: "exact", head: true }),
    supabase
      .from("citas_apartados")
      .select("id", { count: "exact", head: true })
      .in("estado_cita", ["pendiente_seña", "confirmada"]),
    supabase
      .from("cotizaciones_diseno")
      .select("id", { count: "exact", head: true })
      .eq("id_negocio", usuario!.id)
      .eq("estado", "pendiente"),
    supabase.from("inventario").select("cantidad_actual, cantidad_minima_alerta"),
    supabase
      .from("citas_apartados")
      .select("monto_total, fecha_hora_inicio, id_empleado, servicios(nombre), personal(nombre)")
      .eq("estado_cita", "completada")
      .gte("fecha_hora_inicio", seisMesesAtras.toISOString())
      .returns<CitaReporte[]>(),
    supabase
      .from("personal")
      .select("id, nombre, categoria, url_foto, activo")
      .returns<Personal[]>(),
  ]);

  const insumosBajos =
    insumos?.filter((i) => i.cantidad_actual <= i.cantidad_minima_alerta).length ?? 0;

  const estadisticas = [
    {
      etiqueta: "Cotizaciones",
      valor: cotizacionesPendientes ?? 0,
      icono: Palette,
      href: "/panel/cotizaciones",
      alerta: (cotizacionesPendientes ?? 0) > 0,
    },
    {
      etiqueta: "Próximas citas",
      valor: proximasCitas ?? 0,
      icono: CalendarClock,
      href: "/panel/agenda",
    },
    { etiqueta: "Clientas", valor: totalClientas ?? 0, icono: Users, href: "/panel/clientas" },
    {
      etiqueta: "Para reponer",
      valor: insumosBajos,
      icono: PackageOpen,
      href: "/panel/inventario",
      alerta: insumosBajos > 0,
    },
  ];

  return (
    <main className="flex-1 px-6 py-10">
      {negocio && !negocio.tour_completado && (
        <TourBienvenida idNegocio={negocio.id} slugPublico={negocio.slug_publico} />
      )}
      <div className="mx-auto max-w-2xl">
        <h1 className="font-titulo text-2xl font-semibold text-texto-primario">
          Hola{negocio?.nombre_completo ? `, ${negocio.nombre_completo}` : ""}
        </h1>

        <BotonInstalarApp />

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {estadisticas.map((stat) => {
            const Icono = stat.icono;
            return (
              <Link
                key={stat.etiqueta}
                href={stat.href}
                className={`flex flex-col items-center gap-1 rounded-2xl border p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  stat.alerta ? "border-alerta/30 bg-alerta-suave" : "border-borde bg-superficie"
                }`}
              >
                <Icono
                  className={`h-5 w-5 ${stat.alerta ? "text-alerta" : "text-rosado-texto"}`}
                  strokeWidth={1.75}
                />
                <span className="font-titulo text-xl font-semibold text-texto-primario">
                  {stat.valor}
                </span>
                <span className="text-[11px] text-texto-secundario">{stat.etiqueta}</span>
              </Link>
            );
          })}
        </div>

        <ReportesIngresos citas={citasCompletadas ?? []} personal={personal ?? []} />

        {negocio?.es_admin && (
          <Link
            href="/admin"
            className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-rosado/30 bg-rosado-suave p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-texto-primario">
              <ShieldCheck className="h-5 w-5 text-rosado-texto" strokeWidth={1.75} />
              Administración
            </span>
            {(pendientesDeAprobar ?? 0) > 0 ? (
              <span className="shrink-0 rounded-full bg-rosado px-2.5 py-1 text-xs font-semibold text-white">
                {pendientesDeAprobar} pendiente{pendientesDeAprobar === 1 ? "" : "s"}
              </span>
            ) : (
              <ExternalLink className="h-4 w-4 shrink-0 text-texto-secundario" />
            )}
          </Link>
        )}

        {negocio ? (
          <>
            {negocio.slug_publico && <EnlacePublico slug={negocio.slug_publico} />}
            <ConfiguracionNegocio negocio={negocio} />
          </>
        ) : (
          <p className="mt-8 text-sm text-texto-secundario">
            Todavía no encontramos tu perfil de negocio.
          </p>
        )}
      </div>
    </main>
  );
}
