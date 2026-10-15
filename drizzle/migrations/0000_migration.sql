
create type public.app_role as enum ('admin');
create type public.perfil_empresa as enum ('contador', 'revisor_fiscal');

-- Perfiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nombre text,
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- Roles del sistema (separados del perfil)
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- Empresas
create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  razon_social text not null,
  nit text not null,
  dv text not null,
  direccion text not null default '',
  ciudad text not null default '',
  telefono text not null default '',
  correo text not null default '',
  actividad_economica text not null default '',
  moneda text not null default 'COP',
  periodo_inicio date not null,
  periodo_fin date not null,
  regimen text not null default 'Responsable de IVA',
  decimales int not null default 2,
  demo boolean not null default false,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint nit_formato check (nit ~ '^[0-9]{5,15}$'),
  constraint dv_formato check (dv ~ '^[0-9]$'),
  constraint periodo_valido check (periodo_fin >= periodo_inicio)
);
grant select, insert, update, delete on public.empresas to authenticated;
grant all on public.empresas to service_role;
alter table public.empresas enable row level security;

-- Membresías por empresa
create table public.empresa_miembros (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  user_id uuid not null,
  perfil perfil_empresa not null,
  created_at timestamptz not null default now(),
  unique (empresa_id, user_id)
);
grant select, insert, update, delete on public.empresa_miembros to authenticated;
grant all on public.empresa_miembros to service_role;
alter table public.empresa_miembros enable row level security;

create or replace function public.es_miembro(_empresa_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.empresa_miembros where empresa_id = _empresa_id and user_id = auth.uid())
$$;

-- Invitaciones
create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  email text not null,
  perfil perfil_empresa not null,
  expira_en timestamptz not null default (now() + interval '7 days'),
  aceptada_en timestamptz,
  revocada boolean not null default false,
  invitada_por uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.invitaciones to authenticated;
grant all on public.invitaciones to service_role;
alter table public.invitaciones enable row level security;

-- Políticas
create policy "perfil propio o admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "editar perfil propio" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "ver roles propios" on public.user_roles for select to authenticated
  using (user_id = auth.uid());

create policy "ver empresas autorizadas" on public.empresas for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.es_miembro(id));
create policy "admin crea empresas" on public.empresas for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));
create policy "admin edita empresas" on public.empresas for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "admin elimina empresas" on public.empresas for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "ver membresías" on public.empresa_miembros for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "admin gestiona membresías" on public.empresa_miembros for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create policy "admin gestiona invitaciones" on public.invitaciones for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Alta de usuario: perfil + rol admin solo para el correo autorizado
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email)) on conflict do nothing;
  if lower(new.email) = 'vvillamizar2@gmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Aceptar invitaciones vigentes del correo confirmado del usuario actual
create or replace function public.aceptar_invitaciones()
returns int language plpgsql security definer set search_path = public as $$
declare
  _email text;
  _n int := 0;
  r record;
begin
  select lower(email) into _email from auth.users
   where id = auth.uid() and email_confirmed_at is not null;
  if _email is null then return 0; end if;
  for r in select * from public.invitaciones
    where lower(email) = _email and aceptada_en is null and not revocada and expira_en > now()
  loop
    insert into public.empresa_miembros (empresa_id, user_id, perfil)
      values (r.empresa_id, auth.uid(), r.perfil)
      on conflict (empresa_id, user_id) do update set perfil = excluded.perfil;
    update public.invitaciones set aceptada_en = now() where id = r.id;
    _n := _n + 1;
  end loop;
  return _n;
end $$;
revoke execute on function public.aceptar_invitaciones() from public, anon;
grant execute on function public.aceptar_invitaciones() to authenticated;
