-- Enlaces de consulta privada para reservas. El token se genera dentro de
-- Postgres y solo se entrega a quien acaba de reservar.

alter table public.usuarios_negocios
  add column if not exists yape_numero text,
  add column if not exists plin_numero text,
  add column if not exists titular_pago text,
  add column if not exists instrucciones_efectivo text;

create table public.enlaces_consulta_reserva (
  token uuid primary key default gen_random_uuid(),
  id_cita uuid not null unique references public.citas_apartados(id) on delete cascade,
  monto_seña numeric(10, 2) not null default 0,
  creado_en timestamptz not null default now()
);

alter table public.enlaces_consulta_reserva enable row level security;
revoke all on table public.enlaces_consulta_reserva from public, anon, authenticated;

create or replace function public.crear_apartado_con_consulta(
  p_id_negocio uuid,
  p_id_servicio uuid,
  p_nombre_clienta text,
  p_telefono_clienta text,
  p_fecha_hora_inicio timestamptz,
  p_codigo_promocional text,
  p_metodo_pago text,
  p_notas_clienta text,
  p_id_empleado uuid
)
returns table (
  token uuid,
  monto_total numeric,
  monto_seña numeric,
  descuento_aplicado numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reserva record;
  v_token uuid := gen_random_uuid();
begin
  select * into v_reserva
  from public.crear_apartado(
    p_id_negocio => p_id_negocio,
    p_id_servicio => p_id_servicio,
    p_nombre_clienta => p_nombre_clienta,
    p_telefono_clienta => p_telefono_clienta,
    p_fecha_hora_inicio => p_fecha_hora_inicio,
    p_codigo_promocional => p_codigo_promocional,
    p_metodo_pago => p_metodo_pago,
    p_notas_clienta => p_notas_clienta,
    p_id_empleado => p_id_empleado
  );

  if not found then
    raise exception 'No se pudo crear la reserva.';
  end if;

  insert into public.enlaces_consulta_reserva (token, id_cita, monto_seña)
  values (v_token, v_reserva.id, v_reserva.monto_seña);

  return query
    select v_token, v_reserva.monto_total, v_reserva.monto_seña, v_reserva.descuento_aplicado;
end;
$$;

revoke all on function public.crear_apartado_con_consulta(
  uuid, uuid, text, text, timestamptz, text, text, text, uuid
) from public;
grant execute on function public.crear_apartado_con_consulta(
  uuid, uuid, text, text, timestamptz, text, text, text, uuid
) to anon, authenticated, service_role;

create or replace function public.crear_apartado_multiple_con_consulta(
  p_id_negocio uuid,
  p_items jsonb,
  p_nombre_clienta text,
  p_telefono_clienta text,
  p_fecha_hora_inicio timestamptz,
  p_codigo_promocional text,
  p_metodo_pago text,
  p_notas_clienta text
)
returns table (
  token uuid,
  id_grupo_reserva uuid,
  monto_total numeric,
  monto_seña numeric,
  descuento_aplicado numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reserva record;
  v_id_cita uuid;
  v_token uuid := gen_random_uuid();
begin
  select * into v_reserva
  from public.crear_apartado_multiple(
    p_id_negocio => p_id_negocio,
    p_items => p_items,
    p_nombre_clienta => p_nombre_clienta,
    p_telefono_clienta => p_telefono_clienta,
    p_fecha_hora_inicio => p_fecha_hora_inicio,
    p_codigo_promocional => p_codigo_promocional,
    p_metodo_pago => p_metodo_pago,
    p_notas_clienta => p_notas_clienta
  );

  if not found then
    raise exception 'No se pudo crear la reserva.';
  end if;

  select citas_apartados.id into v_id_cita
  from public.citas_apartados
  where citas_apartados.id_grupo_reserva = v_reserva.id_grupo_reserva
  order by citas_apartados.id
  limit 1;

  if v_id_cita is null then
    raise exception 'No se pudo generar el enlace de consulta de la reserva.';
  end if;

  insert into public.enlaces_consulta_reserva (token, id_cita, monto_seña)
  values (v_token, v_id_cita, v_reserva.monto_seña);

  return query
    select
      v_token,
      v_reserva.id_grupo_reserva,
      v_reserva.monto_total,
      v_reserva.monto_seña,
      v_reserva.descuento_aplicado;
end;
$$;

revoke all on function public.crear_apartado_multiple_con_consulta(
  uuid, jsonb, text, text, timestamptz, text, text, text
) from public;
grant execute on function public.crear_apartado_multiple_con_consulta(
  uuid, jsonb, text, text, timestamptz, text, text, text
) to anon, authenticated, service_role;

create or replace function public.detalle_reserva_publica(p_token uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  with principal as (
    select
      enlaces_consulta_reserva.id_cita,
      enlaces_consulta_reserva.monto_seña,
      citas_apartados.id_negocio,
      citas_apartados.id_grupo_reserva,
      citas_apartados.fecha_hora_inicio,
      citas_apartados.estado_cita,
      citas_apartados.metodo_pago
    from public.enlaces_consulta_reserva
    join public.citas_apartados
      on citas_apartados.id = enlaces_consulta_reserva.id_cita
    where enlaces_consulta_reserva.token = p_token
  ),
  filas as (
    select
      citas_apartados.id,
      citas_apartados.monto_total,
      citas_apartados.monto_seña_pagado,
      servicios.nombre as nombre_servicio,
      servicios.es_por_encargo,
      personal.nombre as nombre_profesional
    from principal
    join public.citas_apartados
      on (
        principal.id_grupo_reserva is not null
        and citas_apartados.id_grupo_reserva = principal.id_grupo_reserva
      ) or (
        principal.id_grupo_reserva is null
        and citas_apartados.id = principal.id_cita
      )
    join public.servicios on servicios.id = citas_apartados.id_servicio
    left join public.personal on personal.id = citas_apartados.id_empleado
  )
  select jsonb_build_object(
    'slug_publico', negocios.slug_publico,
    'nombre_negocio', negocios.nombre_negocio,
    'telefono_negocio', negocios.telefono,
    'yape_numero', negocios.yape_numero,
    'plin_numero', negocios.plin_numero,
    'titular_pago', negocios.titular_pago,
    'instrucciones_efectivo', negocios.instrucciones_efectivo,
    'fecha_hora_inicio', principal.fecha_hora_inicio,
    'estado_cita', principal.estado_cita,
    'metodo_pago', principal.metodo_pago,
    'es_por_encargo', coalesce(bool_or(filas.es_por_encargo), false),
    'monto_total', coalesce(sum(filas.monto_total), 0),
    'monto_seña', principal.monto_seña,
    'monto_seña_pagado', coalesce(sum(filas.monto_seña_pagado), 0),
    'servicios', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'nombre', filas.nombre_servicio,
          'profesional', filas.nombre_profesional
        )
        order by filas.id
      ),
      '[]'::jsonb
    )
  )
  from principal
  join public.usuarios_negocios as negocios on negocios.id = principal.id_negocio
  join filas on true
  group by
    negocios.slug_publico,
    negocios.nombre_negocio,
    negocios.telefono,
    negocios.yape_numero,
    negocios.plin_numero,
    negocios.titular_pago,
    negocios.instrucciones_efectivo,
    principal.fecha_hora_inicio,
    principal.estado_cita,
    principal.metodo_pago,
    principal.monto_seña;
$$;

revoke all on function public.detalle_reserva_publica(uuid) from public;
grant execute on function public.detalle_reserva_publica(uuid) to anon, authenticated, service_role;
