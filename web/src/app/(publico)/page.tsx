import Link from "next/link";
import {
  Sparkles,
  QrCode,
  Calendar,
  CreditCard,
  Users,
  Award,
  Receipt,
  ArrowRight,
  CheckCircle2,
  Phone,
  ShieldCheck,
  Zap,
  Clock,
  Heart,
  Palette,
  ChevronRight,
  Smartphone,
} from "lucide-react";
import { IconoMarca } from "@/components/icono-marca";

export default function PaginaInicio() {
  return (
    <div className="flex min-h-screen flex-col bg-fondo text-texto-primario selection:bg-rosado-suave selection:text-rosado">
      {/* 1. Header / Navegación Principal */}
      <header className="sticky top-0 z-50 border-b border-borde bg-superficie/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5 transition-transform hover:scale-105">
            <IconoMarca className="h-7 w-7 text-rosado-texto" />
            <span className="font-titulo text-2xl font-bold tracking-tight text-texto-primario">
              Florece
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-texto-secundario md:flex">
            <a href="#caracteristicas" className="transition-colors hover:text-rosado-texto">
              Funciones
            </a>
            <a href="#como-funciona" className="transition-colors hover:text-rosado-texto">
              Cómo funciona
            </a>
            <a href="#precios" className="transition-colors hover:text-rosado-texto">
              Precios
            </a>
            <a href="#demo" className="transition-colors hover:text-rosado-texto">
              Demo en vivo
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/ingresar"
              className="rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-texto-primario transition-colors hover:bg-rosado-suave/50 hover:text-rosado-texto"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/registro"
              className="hidden rounded-full bg-rosado px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_4px_14px_rgba(147,80,96,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(147,80,96,0.45)] sm:inline-flex"
            >
              Comenzar gratis
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero Section */}
        <section className="relative overflow-hidden px-6 pt-16 pb-20 sm:pt-24 sm:pb-32">
          {/* Luces de fondo decorativas */}
          <div className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-gradient-to-tr from-rosado-suave to-dorado-suave opacity-60 blur-3xl" />

          <div className="mx-auto max-w-5xl text-center">
            {/* Badge de lanzamiento */}
            <div className="inline-flex items-center gap-2 rounded-full border border-rosado/30 bg-rosado-suave/70 px-4 py-1.5 text-xs font-semibold text-rosado-texto shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              La plataforma #1 de reservas y cotizaciones para salones de belleza
            </div>

            {/* Título Principal */}
            <h1 className="font-titulo mt-6 text-4xl font-semibold leading-[1.15] text-texto-primario sm:text-6xl sm:leading-[1.12]">
              Tu salón de belleza en piloto automático:{" "}
              <span className="bg-gradient-to-r from-rosado-texto to-dorado bg-clip-text text-transparent">
                reservas, cotizaciones y abonos
              </span>
            </h1>

            {/* Subtítulo descriptivo */}
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-texto-secundario sm:text-lg">
              Carta digital con código QR interactivo, cotizador de diseños personalizados con fotos,
              reserva de turnos 24/7, cobro de adelantos con <strong>Yape y Plin</strong>, y agenda
              inteligente para todo tu equipo.
            </p>

            {/* Botones de Acción (CTAs) */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/registro"
                className="flex items-center gap-2 rounded-full bg-rosado px-8 py-4 text-sm font-semibold uppercase tracking-wider text-white shadow-[0_6px_20px_rgba(147,80,96,0.4)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(147,80,96,0.5)]"
              >
                Crear mi salón gratis
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/oh-diosas"
                className="flex items-center gap-2 rounded-full border border-rosado/40 bg-superficie px-7 py-4 text-sm font-semibold uppercase tracking-wide text-rosado-texto shadow-xs transition-all hover:-translate-y-0.5 hover:border-rosado hover:bg-rosado-suave/30"
              >
                <Sparkles className="h-4 w-4" />
                Ver demo en vivo
              </Link>
            </div>

            {/* Enlace secundario de inicio de sesión */}
            <p className="mt-4 text-xs text-texto-secundario">
              ¿Ya tenés una cuenta registrada?{" "}
              <Link href="/ingresar" className="font-semibold text-rosado-texto underline hover:opacity-80">
                Iniciá sesión acá
              </Link>
            </p>

            {/* Métricas destacadas */}
            <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-borde bg-superficie/80 p-4 shadow-xs backdrop-blur">
                <p className="font-titulo text-2xl font-bold text-rosado-texto sm:text-3xl">0%</p>
                <p className="mt-1 text-xs text-texto-secundario">Sin comisiones por cita</p>
              </div>
              <div className="rounded-2xl border border-borde bg-superficie/80 p-4 shadow-xs backdrop-blur">
                <p className="font-titulo text-2xl font-bold text-rosado-texto sm:text-3xl">24/7</p>
                <p className="mt-1 text-xs text-texto-secundario">Reservas automáticas</p>
              </div>
              <div className="rounded-2xl border border-borde bg-superficie/80 p-4 shadow-xs backdrop-blur">
                <p className="font-titulo text-2xl font-bold text-rosado-texto sm:text-3xl">-80%</p>
                <p className="mt-1 text-xs text-texto-secundario">Inasistencias con abono previo</p>
              </div>
              <div className="rounded-2xl border border-borde bg-superficie/80 p-4 shadow-xs backdrop-blur">
                <p className="font-titulo text-2xl font-bold text-rosado-texto sm:text-3xl">100%</p>
                <p className="mt-1 text-xs text-texto-secundario">Integrado con WhatsApp</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Sección de Funcionalidades Principales */}
        <section id="caracteristicas" className="border-t border-borde bg-superficie px-6 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-rosado-texto">
                Todo en una sola plataforma
              </span>
              <h2 className="font-titulo mt-2 text-3xl font-semibold text-texto-primario sm:text-4xl">
                Diseñado exclusivamente para la industria de la belleza
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm text-texto-secundario sm:text-base">
                Olvidate de agendar en cuadernos o perder horas respondiendo mensajes repetitivos por WhatsApp.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {/* Card 1: Carta QR */}
              <div className="group rounded-3xl border border-borde bg-fondo p-7 shadow-xs transition-all hover:-translate-y-1.5 hover:border-rosado/40 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rosado text-white shadow-[0_4px_12px_rgba(147,80,96,0.3)]">
                  <QrCode className="h-6 w-6" />
                </div>
                <h3 className="font-titulo mt-5 text-xl font-semibold text-texto-primario">
                  Carta Digital con Código QR
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Tus clientas escanean tu código desde la mesa, tarjeta o Instagram. Navegan con pestañas
                  por categorías (Uñas, Pestañas, Cabello) y buscador en vivo.
                </p>
              </div>

              {/* Card 2: Cotizador de Diseños */}
              <div className="group rounded-3xl border border-borde bg-fondo p-7 shadow-xs transition-all hover:-translate-y-1.5 hover:border-rosado/40 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rosado text-white shadow-[0_4px_12px_rgba(147,80,96,0.3)]">
                  <Palette className="h-6 w-6" />
                </div>
                <h3 className="font-titulo mt-5 text-xl font-semibold text-texto-primario">
                  Cotizador de Diseños (Nail Art)
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  ¿La clienta tiene una foto de Pinterest o Instagram? Puede subirla directamente indicando
                  largo y técnica. Tú revisas la foto en alta resolución y cotizas en 1 click a WhatsApp.
                </p>
              </div>

              {/* Card 3: Cobro de Abonos */}
              <div className="group rounded-3xl border border-borde bg-fondo p-7 shadow-xs transition-all hover:-translate-y-1.5 hover:border-rosado/40 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rosado text-white shadow-[0_4px_12px_rgba(147,80,96,0.3)]">
                  <CreditCard className="h-6 w-6" />
                </div>
                <h3 className="font-titulo mt-5 text-xl font-semibold text-texto-primario">
                  Abonos con Yape, Plin y Efectivo
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Exige un adelanto para apartar el turno. Las clientas transfieren directo a tu número y te
                  envían el comprobante por WhatsApp para confirmar su cita.
                </p>
              </div>

              {/* Card 4: Agenda y Equipo */}
              <div className="group rounded-3xl border border-borde bg-fondo p-7 shadow-xs transition-all hover:-translate-y-1.5 hover:border-rosado/40 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rosado text-white shadow-[0_4px_12px_rgba(147,80,96,0.3)]">
                  <Users className="h-6 w-6" />
                </div>
                <h3 className="font-titulo mt-5 text-xl font-semibold text-texto-primario">
                  Gestión de Personal y Turnos
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Asigna servicios a especialistas específicas. Permite que la clienta elija a su profesional
                  favorita o reserve varios servicios juntos en un solo turno sin choques de horario.
                </p>
              </div>

              {/* Card 5: Precios Fijos y 'Desde' */}
              <div className="group rounded-3xl border border-borde bg-fondo p-7 shadow-xs transition-all hover:-translate-y-1.5 hover:border-rosado/40 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rosado text-white shadow-[0_4px_12px_rgba(147,80,96,0.3)]">
                  <Zap className="h-6 w-6" />
                </div>
                <h3 className="font-titulo mt-5 text-xl font-semibold text-texto-primario">
                  Precios Fijos y Opción &ldquo;Desde&rdquo;
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Para servicios donde el precio final depende del largo, pedrería o decoración, puedes
                  activar la opción &ldquo;Desde S/ XX&rdquo; para total transparencia con tu clienta.
                </p>
              </div>

              {/* Card 6: Lealtad y Recibos */}
              <div className="group rounded-3xl border border-borde bg-fondo p-7 shadow-xs transition-all hover:-translate-y-1.5 hover:border-rosado/40 hover:shadow-md">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rosado text-white shadow-[0_4px_12px_rgba(147,80,96,0.3)]">
                  <Award className="h-6 w-6" />
                </div>
                <h3 className="font-titulo mt-5 text-xl font-semibold text-texto-primario">
                  Fidelización, Cupones y Recibos
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Premia la lealtad de tus clientas acumulando visitas para descuentos automáticos. Genera y
                  comparte comprobantes digitales de pago con diseño profesional.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Cómo Funciona en 3 Pasos */}
        <section id="como-funciona" className="px-6 py-20 sm:py-28">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-rosado-texto">
                Simple, rápido y sin complicaciones
              </span>
              <h2 className="font-titulo mt-2 text-3xl font-semibold text-texto-primario sm:text-4xl">
                Empieza a recibir reservas en 3 pasos
              </h2>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="relative flex flex-col items-center rounded-3xl border border-borde bg-superficie p-8 text-center shadow-xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rosado text-lg font-bold text-white shadow-md">
                  1
                </div>
                <h3 className="font-titulo mt-5 text-lg font-semibold text-texto-primario">
                  Creá tu carta digital
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Cargá tus servicios, precios, tiempos de atención, fotos y tus números de Yape o Plin en
                  menos de 5 minutos.
                </p>
              </div>

              <div className="relative flex flex-col items-center rounded-3xl border border-borde bg-superficie p-8 text-center shadow-xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rosado text-lg font-bold text-white shadow-md">
                  2
                </div>
                <h3 className="font-titulo mt-5 text-lg font-semibold text-texto-primario">
                  Compartí tu QR o Link
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Pegá tu link en tu perfil de Instagram, envialo por WhatsApp o descargá tu código QR listo
                  para imprimir en tu local.
                </p>
              </div>

              <div className="relative flex flex-col items-center rounded-3xl border border-borde bg-superficie p-8 text-center shadow-xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rosado text-lg font-bold text-white shadow-md">
                  3
                </div>
                <h3 className="font-titulo mt-5 text-lg font-semibold text-texto-primario">
                  Recibí citas confirmadas
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-texto-secundario sm:text-sm">
                  Tus clientas eligen su horario, envían su abono y la cita aparece organizada en tu agenda
                  en tiempo real.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Demo en Vivo Callout */}
        <section id="demo" className="border-t border-borde bg-gradient-to-br from-rosado-suave/60 via-superficie to-fondo px-6 py-16">
          <div className="mx-auto max-w-4xl rounded-3xl border border-rosado/30 bg-superficie/90 p-8 text-center shadow-lg backdrop-blur sm:p-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rosado-suave px-3 py-1 text-xs font-semibold text-rosado-texto">
              <Sparkles className="h-3.5 w-3.5" />
              Experiencia Real
            </span>
            <h2 className="font-titulo mt-4 text-2xl font-bold text-texto-primario sm:text-4xl">
              Mirá cómo lo ven tus clientas al escanear tu QR
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-xs text-texto-secundario sm:text-sm">
              Probá la carta pública interactiva de <strong>Oh!diosas</strong> con catálogo por categorías,
              buscador y módulo de cotización de diseños.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/oh-diosas"
                className="flex items-center gap-2 rounded-full bg-rosado px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_6px_16px_rgba(147,80,96,0.35)] transition-all hover:-translate-y-0.5"
              >
                Abrir salón de demostración
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 6. Sección de Precios e Inversión */}
        <section id="precios" className="border-t border-borde bg-superficie px-6 py-20 sm:py-28">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-dorado-suave px-3.5 py-1 text-xs font-semibold text-dorado">
                <Sparkles className="h-3.5 w-3.5" />
                Inversión Transparente y Accesible
              </span>
              <h2 className="font-titulo mt-3 text-3xl font-semibold text-texto-primario sm:text-4xl">
                Sin mensualidades abusivas ni comisiones por cita
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-texto-secundario sm:text-base">
                Digitalizá tu salón para siempre con un único pago inicial y mantené tu plataforma en la nube
                con un costo anual accesible.
              </p>
            </div>

            <div className="mx-auto mt-12 max-w-3xl overflow-hidden rounded-3xl border-2 border-rosado/40 bg-fondo shadow-xl">
              {/* Encabezado de la tarjeta */}
              <div className="bg-gradient-to-r from-rosado/10 via-dorado-suave/30 to-rosado-suave/40 px-8 py-8 text-center sm:px-12 sm:py-10">
                <span className="inline-block rounded-full bg-rosado px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs">
                  💎 Licencia Profesional Completa
                </span>

                <div className="mt-6 flex flex-col items-center justify-center gap-1 sm:flex-row sm:items-baseline sm:gap-3">
                  <span className="font-titulo text-5xl font-bold tracking-tight text-texto-primario sm:text-6xl">
                    S/ 100
                  </span>
                  <span className="text-sm font-semibold uppercase tracking-wider text-rosado-texto">
                    Pago Único Permanente
                  </span>
                </div>

                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-dorado/30 bg-superficie/90 px-4 py-1.5 text-xs font-medium text-texto-primario shadow-xs">
                  <Clock className="h-3.5 w-3.5 text-dorado" />
                  <span>
                    + solo <strong>S/ 50 al año</strong> de mantenimiento de servidor y soporte técnico
                  </span>
                </div>
              </div>

              {/* Lista de beneficios incluidos */}
              <div className="px-8 py-8 sm:px-12 sm:py-10">
                <p className="text-xs font-semibold uppercase tracking-wider text-texto-secundario">
                  Todo lo que incluye tu plataforma:
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Carta Digital con Código QR</strong> personalizado con tu marca y colores.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Cotizador de Diseños (Nail Art)</strong> con subida de fotos y presupuesto a WhatsApp.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Reservas online 24/7</strong> sin límite de citas ni comisiones por reserva.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Cobro de Abonos</strong> con Yape, Plin y Efectivo para asegurar turnos.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Agenda multi-personal</strong> para todas tus especialistas y colaboradoras.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Precios fijos y opción &ldquo;Desde&rdquo;</strong> para trabajos variables.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Programa de lealtad</strong> (visitas acumuladas) y cupones de descuento.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-exito" />
                    <span className="text-xs text-texto-primario sm:text-sm">
                      <strong>Mantenimiento anual (S/ 50/año)</strong>: hosting rápido en la nube, copias de seguridad y soporte.
                    </span>
                  </div>
                </div>

                <div className="mt-8 flex flex-col items-center justify-center gap-3 border-t border-borde pt-6 sm:flex-row">
                  <Link
                    href="/registro"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-rosado px-8 py-4 text-xs font-bold uppercase tracking-wider text-white shadow-[0_6px_20px_rgba(147,80,96,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(147,80,96,0.45)] sm:w-auto"
                  >
                    Comenzar con mi salón 🚀
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/ingresar"
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-borde bg-superficie px-7 py-4 text-xs font-semibold uppercase tracking-wider text-texto-primario shadow-xs transition-all hover:border-rosado hover:bg-rosado-suave/30 sm:w-auto"
                  >
                    Ya tengo cuenta · Iniciar sesión
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Banner Final CTA */}
        <section className="px-6 py-20 sm:py-24">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-r from-rosado to-[#b36375] px-8 py-14 text-center text-white shadow-xl sm:px-16">
            <h2 className="font-titulo text-3xl font-bold leading-tight sm:text-4xl">
              Comenzá hoy a transformar la experiencia de tu salón
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
              Creá tu cuenta gratis en menos de 2 minutos. Sin tarjeta de crédito requerida y sin
              compromisos.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/registro"
                className="rounded-full bg-white px-8 py-4 text-xs font-bold uppercase tracking-wider text-rosado shadow-md transition-all hover:-translate-y-0.5 hover:bg-rosado-suave hover:text-rosado-texto"
              >
                Crear mi cuenta gratis 🚀
              </Link>
              <Link
                href="/ingresar"
                className="rounded-full border border-white/40 bg-white/10 px-8 py-4 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur transition-all hover:bg-white/20"
              >
                Iniciar sesión
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer Profesional */}
      <footer className="border-t border-borde bg-superficie px-6 py-12 text-center text-xs text-texto-secundario">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2">
            <IconoMarca className="h-5 w-5 text-rosado-texto" />
            <span className="font-titulo text-base font-bold text-texto-primario">Florece</span>
            <span>· Software de gestión y reservas para estética</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/ingresar" className="hover:text-rosado-texto transition-colors">
              Iniciar sesión
            </Link>
            <Link href="/registro" className="hover:text-rosado-texto transition-colors">
              Registrar salón
            </Link>
            <Link href="/terminos" className="hover:text-rosado-texto transition-colors">
              Términos
            </Link>
            <Link href="/privacidad" className="hover:text-rosado-texto transition-colors">
              Privacidad
            </Link>
          </div>
        </div>
        <p className="mt-6 text-[11px] text-texto-secundario/80">
          © {new Date().getFullYear()} Florece SaaS. Diseñado con ❤️ para la comunidad de manicuristas y profesionales de belleza.
        </p>
      </footer>
    </div>
  );
}
