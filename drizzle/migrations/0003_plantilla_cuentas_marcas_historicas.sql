alter table public.plantilla_cuentas add column if not exists historica boolean not null default false;
alter table public.plantilla_cuentas add column if not exists nota_fuente text;
alter table public.plantilla_cuentas add column if not exists codigo_reconstruido boolean not null default false;
comment on column public.plantilla_cuentas.historica is 'Cuenta histórica o de compatibilidad (p. ej. ajustes por inflación); no para uso ordinario';
comment on column public.plantilla_cuentas.codigo_reconstruido is 'El código no aparece literal en la fuente; se dedujo de sus subcuentas';