// Datos de ejemplo del modo demostración (DATOS_MODO=memoria en desarrollo).
// Son ficticios y públicos: nunca pongas aquí datos reales ni una contraseña que uses en otro lado.
// Cada historia agrega aquí sus datos de ejemplo (productos, pedidos...).

import type { Rol } from "@/lib/tiendas/tipos";

export interface UsuarioDemo {
  id: string;
  correo: string;
  contrasena: string;
}

/** Contraseña de todas las cuentas de ejemplo. Solo sirve en el modo demostración. */
export const CONTRASENA_DEMO = "demo2026x";

// Mismos identificadores que supabase/tests/00_multitenant_rls.test.sql: Ana y Beto.
export const USUARIOS_DEMO: readonly UsuarioDemo[] = [
  { id: "11111111-1111-1111-1111-111111111111", correo: "ana@ejemplo.test", contrasena: CONTRASENA_DEMO },
  { id: "22222222-2222-2222-2222-222222222222", correo: "beto@ejemplo.test", contrasena: CONTRASENA_DEMO },
];

export interface TiendaDemo {
  id: string;
  nombre: string;
  slug: string;
  miembros: readonly { usuarioId: string; rol: Rol }[];
}

// Tienda de ejemplo (spec H-02, regla 20). Mismo identificador que supabase/seed.sql.
// Ana es su dueña; Beto no tiene tienda, para poder probar la creación.
export const TIENDAS_DEMO: readonly TiendaDemo[] = [
  {
    id: "00000000-0000-0000-0000-0000000000a1",
    nombre: "Tienda Andina",
    slug: "tienda-andina",
    miembros: [{ usuarioId: "11111111-1111-1111-1111-111111111111", rol: "duena" }],
  },
];
