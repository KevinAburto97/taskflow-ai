import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { leerEnv } from "@/lib/env";

/**
 * Cliente de Supabase para Server Components, Server Actions y route handlers.
 * Usa la sesión del usuario (cookies) y la clave PUBLICABLE: todo pasa por RLS.
 * La clave secreta (SUPABASE_SECRET_KEY) nunca se usa para leer datos de usuarios.
 */
export async function crearClienteServidor() {
  const env = leerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local");
  }
  const almacen = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return almacen.getAll();
      },
      setAll(lista) {
        try {
          for (const { name, value, options } of lista) almacen.set(name, value, options);
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy de sesión las renueva.
        }
      },
    },
  });
}
