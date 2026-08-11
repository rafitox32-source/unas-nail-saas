-- Agregar columna precio_desde a la tabla servicios
-- Permite indicar si el precio es un monto inicial ("Desde S/ X") o fijo.

alter table public.servicios
  add column if not exists precio_desde boolean not null default false;
