import { NextResponse } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { enviarNotificaciones, type SuscripcionPush } from "@/lib/enviar-push";

export async function POST(peticion: Request) {
  try {
    const formData = await peticion.formData();
    const idNegocio = formData.get("idNegocio") as string | null;
    const nombreClienta = (formData.get("nombreClienta") as string | null)?.trim();
    const telefonoClienta = (formData.get("telefonoClienta") as string | null)?.trim();
    const largoUnas = formData.get("largoUnas") as string | null;
    const tecnicaSugerida = formData.get("tecnicaSugerida") as string | null;
    const detallesDiseno = (formData.get("detallesDiseno") as string | null)?.trim() || null;
    const fechaDeseada = (formData.get("fechaDeseada") as string | null)?.trim() || null;
    const foto = formData.get("foto") as File | null;

    if (!idNegocio || !nombreClienta || !telefonoClienta || !foto) {
      return NextResponse.json(
        { ok: false, error: "Faltan campos obligatorios o la foto del diseño." },
        { status: 400 },
      );
    }

    const supabase = await crearClienteServidor();

    // 1. Subir la foto al bucket fotos-galeria en la carpeta cotizaciones
    const idCotizacion = crypto.randomUUID();
    const extension = foto.name.split(".").pop() || "jpg";
    const nombreArchivoLimpio = foto.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const rutaArchivo = `${idNegocio}/cotizaciones/${idCotizacion}-${nombreArchivoLimpio}`;

    const { error: errorSubida } = await supabase.storage
      .from("fotos-galeria")
      .upload(rutaArchivo, foto, {
        cacheControl: "3600",
        upsert: false,
      });

    if (errorSubida) {
      console.error("Error al subir foto de cotización:", errorSubida);
      return NextResponse.json(
        { ok: false, error: "No se pudo subir la foto de referencia." },
        { status: 500 },
      );
    }

    const {
      data: { publicUrl: urlFotoReferencia },
    } = supabase.storage.from("fotos-galeria").getPublicUrl(rutaArchivo);

    // 2. Insertar en la tabla cotizaciones_diseno
    const { data: cotizacion, error: errorInsert } = await supabase
      .from("cotizaciones_diseno")
      .insert({
        id: idCotizacion,
        id_negocio: idNegocio,
        nombre_clienta: nombreClienta,
        telefono_clienta: telefonoClienta,
        url_foto_referencia: urlFotoReferencia,
        ruta_archivo: rutaArchivo,
        largo_unas: largoUnas,
        tecnica_sugerida: tecnicaSugerida,
        detalles_diseno: detallesDiseno,
        fecha_deseada: fechaDeseada,
        estado: "pendiente",
      })
      .select()
      .single();

    if (errorInsert) {
      console.error("Error al insertar cotización:", errorInsert);
      // Limpiar archivo huérfano si falla
      await supabase.storage.from("fotos-galeria").remove([rutaArchivo]);
      return NextResponse.json(
        { ok: false, error: "No se pudo registrar la solicitud de cotización." },
        { status: 500 },
      );
    }

    // 3. Notificación Web Push opcional para el negocio
    try {
      const { data: subsData } = await supabase.rpc("suscripciones_para_negocio", {
        p_id_negocio: idNegocio,
      });
      const suscripciones = subsData as SuscripcionPush[] | null;

      if (suscripciones && suscripciones.length > 0) {
        const { endpointsExpirados } = await enviarNotificaciones(suscripciones, {
          titulo: "Nueva cotización de diseño 💅",
          cuerpo: `${nombreClienta} envió una foto de referencia para cotizar.`,
          url: "/panel/cotizaciones",
        });
        if (endpointsExpirados.length > 0) {
          await Promise.all(
            endpointsExpirados.map((endpoint) =>
              supabase.rpc("eliminar_suscripcion_push", { p_endpoint: endpoint }),
            ),
          );
        }
      }
    } catch (e) {
      // Si falla la notificación push no debe abortar la creación de la cotización
      console.error("Error al enviar notificación push de cotización:", e);
    }

    return NextResponse.json({
      ok: true,
      cotizacion,
    });
  } catch (error) {
    console.error("Error inesperado en creación de cotización:", error);
    return NextResponse.json(
      { ok: false, error: "Ocurrió un error inesperado al procesar la cotización." },
      { status: 500 },
    );
  }
}
