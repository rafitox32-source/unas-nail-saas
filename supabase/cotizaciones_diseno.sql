-- ============================================================================
-- Cotizaciones de diseños personalizados
-- Permite que clientas que escanean el QR envíen fotos de referencia para cotizar
-- ============================================================================

create table if not exists public.cotizaciones_diseno (
  id uuid primary key default gen_random_uuid(),
  id_negocio uuid not null references public.usuarios_negocios (id) on delete cascade,
  nombre_clienta text not null,
  telefono_clienta text not null,
  url_foto_referencia text not null,
  ruta_archivo text,
  largo_unas text,
  tecnica_sugerida text,
  detalles_diseno text,
  fecha_deseada date,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'cotizada', 'agendada', 'rechazada')),
  precio_estimado numeric(10, 2),
  duracion_estimada_minutos integer,
  monto_seña_sugerido numeric(10, 2),
  notas_negocio text,
  respondido_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index if not exists idx_cotizaciones_id_negocio on public.cotizaciones_diseno (id_negocio);
create index if not exists idx_cotizaciones_estado on public.cotizaciones_diseno (estado);
create index if not exists idx_cotizaciones_creado_en on public.cotizaciones_diseno (creado_en desc);

alter table public.cotizaciones_diseno enable row level security;

-- La dueña del negocio puede ver y gestionar todas sus cotizaciones
create policy "negocio_administra_sus_cotizaciones"
  on public.cotizaciones_diseno for all
  to authenticated
  using ((select auth.uid()) = id_negocio)
  with check ((select auth.uid()) = id_negocio);

-- Trigger para actualizar marca de tiempo
create or replace trigger trg_cotizaciones_actualizado_en
  before update on public.cotizaciones_diseno
  for each row execute function public.actualizar_marca_de_tiempo();
