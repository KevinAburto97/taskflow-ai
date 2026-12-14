-- Datos de prueba ficticios (nunca datos reales). Se cargan con `supabase db reset`.
-- Dos organizaciones para probar el aislamiento entre tiendas.
insert into public.organizaciones (id, nombre, slug) values
  ('00000000-0000-0000-0000-0000000000a1', 'Tienda Andina', 'tienda-andina'),
  ('00000000-0000-0000-0000-0000000000b2', 'Bodega Pacífico', 'bodega-pacifico')
on conflict (id) do nothing;
