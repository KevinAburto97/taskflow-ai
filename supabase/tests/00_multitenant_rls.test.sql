-- Pruebas de RLS con pgTAP. Se corren con: npm run db:test  (supabase test db)
-- Ana es dueña de Tienda Andina; Beto es cliente de Bodega Pacífico. Ninguno ve la organización del otro.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'ana@ejemplo.test'),
  ('22222222-2222-2222-2222-222222222222', 'beto@ejemplo.test');

insert into public.miembros (organizacion_id, usuario_id, rol) values
  ('00000000-0000-0000-0000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'duena'),
  ('00000000-0000-0000-0000-0000000000b2', '22222222-2222-2222-2222-222222222222', 'cliente');

-- Ana
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select results_eq(
  'select slug from public.organizaciones',
  $$ values ('tienda-andina'::text) $$,
  'Ana solo ve su organización'
);
select is_empty(
  $$ select 1 from public.miembros where organizacion_id = '00000000-0000-0000-0000-0000000000b2' $$,
  'Ana no ve los miembros de otra organización'
);

-- Beto (cliente) no puede agregarse como admin en la organización de Ana
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok(
  $$ insert into public.miembros (organizacion_id, usuario_id, rol)
     values ('00000000-0000-0000-0000-0000000000a1', '22222222-2222-2222-2222-222222222222', 'admin') $$,
  '42501',
  null,
  'Beto no puede unirse solo a otra organización'
);
select is_empty(
  $$ update public.organizaciones set nombre = 'Hackeada' where id = '00000000-0000-0000-0000-0000000000b2' returning 1 $$,
  'Un cliente no puede renombrar su organización'
);

-- Anónimo: no ve nada
reset role;
set local role anon;
select is_empty('select 1 from public.organizaciones', 'Un visitante anónimo no ve organizaciones');

select * from finish();
rollback;
