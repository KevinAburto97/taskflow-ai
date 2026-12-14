-- TaskFlow AI · base multi-tenant
-- Cada tienda es una ORGANIZACIÓN (espacio de trabajo). Toda tabla con datos de negocio
-- lleva organizacion_id y RLS que pregunta "¿el usuario es miembro de esa organización?".
-- Reglas: RLS siempre activo; cambios de esquema solo por migración; nada de service role en el cliente.

create extension if not exists vector with schema extensions;

-- ---------- Organizaciones y miembros ----------
create table public.organizaciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  creado_en timestamptz not null default now()
);

create type public.rol_miembro as enum ('duena', 'admin', 'vendedor', 'cliente');

create table public.miembros (
  organizacion_id uuid not null references public.organizaciones (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  rol public.rol_miembro not null default 'cliente',
  creado_en timestamptz not null default now(),
  primary key (organizacion_id, usuario_id)
);
create index miembros_usuario_idx on public.miembros (usuario_id);

alter table public.organizaciones enable row level security;
alter table public.miembros enable row level security;

-- ---------- Funciones de acceso (usadas por todas las políticas) ----------
-- security definer + search_path vacío: consultan miembros sin recursión de RLS y sin secuestro de esquema.
create or replace function public.es_miembro(org uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.miembros m
    where m.organizacion_id = org and m.usuario_id = (select auth.uid())
  );
$$;

create or replace function public.tiene_rol(org uuid, roles public.rol_miembro[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.miembros m
    where m.organizacion_id = org and m.usuario_id = (select auth.uid()) and m.rol = any (roles)
  );
$$;

revoke execute on function public.es_miembro(uuid) from anon, public;
revoke execute on function public.tiene_rol(uuid, public.rol_miembro[]) from anon, public;
grant execute on function public.es_miembro(uuid) to authenticated;
grant execute on function public.tiene_rol(uuid, public.rol_miembro[]) to authenticated;

-- ---------- Políticas ----------
create policy "miembros ven su organización" on public.organizaciones
  for select to authenticated using (public.es_miembro(id));

create policy "dueña y admin editan la organización" on public.organizaciones
  for update to authenticated
  using (public.tiene_rol(id, '{duena,admin}'))
  with check (public.tiene_rol(id, '{duena,admin}'));

create policy "miembros ven a los miembros de su organización" on public.miembros
  for select to authenticated using (public.es_miembro(organizacion_id));

create policy "dueña y admin agregan miembros" on public.miembros
  for insert to authenticated with check (public.tiene_rol(organizacion_id, '{duena,admin}'));

create policy "dueña y admin cambian roles" on public.miembros
  for update to authenticated
  using (public.tiene_rol(organizacion_id, '{duena,admin}'))
  with check (public.tiene_rol(organizacion_id, '{duena,admin}'));

create policy "dueña y admin quitan miembros" on public.miembros
  for delete to authenticated using (public.tiene_rol(organizacion_id, '{duena,admin}'));

-- ---------- Crear una organización (la persona que la crea queda como dueña) ----------
create or replace function public.crear_organizacion(p_nombre text, p_slug text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nueva uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Necesitas iniciar sesión';
  end if;
  insert into public.organizaciones (nombre, slug) values (p_nombre, p_slug) returning id into nueva;
  insert into public.miembros (organizacion_id, usuario_id, rol) values (nueva, (select auth.uid()), 'duena');
  return nueva;
end;
$$;

revoke execute on function public.crear_organizacion(text, text) from anon, public;
grant execute on function public.crear_organizacion(text, text) to authenticated;
