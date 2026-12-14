import { createBrowserClient } from "@supabase/ssr";

/** Cliente de Supabase para componentes "use client". Solo la URL y la clave publicable. */
export function crearClienteNavegador() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !clave) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  return createBrowserClient(url, clave);
}
