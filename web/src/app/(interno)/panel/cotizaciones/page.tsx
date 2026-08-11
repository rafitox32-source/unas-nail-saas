import { crearClienteServidor } from "@/lib/supabase/servidor";
import { GestionCotizaciones } from "@/components/interno/gestion-cotizaciones";
import type { CotizacionDiseno, Negocio } from "@/lib/tipos";

export default async function PaginaCotizaciones() {
  const supabase = await crearClienteServidor();
  const {
    data: { user: usuario },
  } = await supabase.auth.getUser();

  const { data: negocio } = await supabase
    .from("usuarios_negocios")
    .select("nombre_negocio, slug_publico")
    .eq("id", usuario!.id)
    .maybeSingle<{ nombre_negocio: string; slug_publico: string | null }>();

  const { data: cotizaciones } = await supabase
    .from("cotizaciones_diseno")
    .select(
      "id, id_negocio, nombre_clienta, telefono_clienta, url_foto_referencia, ruta_archivo, largo_unas, tecnica_sugerida, detalles_diseno, fecha_deseada, estado, precio_estimado, duracion_estimada_minutos, monto_seña_sugerido, notas_negocio, respondido_en, creado_en, actualizado_en",
    )
    .eq("id_negocio", usuario!.id)
    .order("creado_en", { ascending: false })
    .returns<CotizacionDiseno[]>();

  return (
    <main className="mx-auto max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <GestionCotizaciones
        idNegocio={usuario!.id}
        nombreNegocio={negocio?.nombre_negocio || "Mi Negocio"}
        slugPublico={negocio?.slug_publico || null}
        cotizacionesIniciales={cotizaciones ?? []}
      />
    </main>
  );
}
