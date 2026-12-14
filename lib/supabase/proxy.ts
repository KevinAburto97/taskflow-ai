import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Renueva la sesión de Supabase en cada petición (lo llama proxy.ts) y dice si hay un usuario.
 * Usa la clave publicable y las cookies de la petición: todo pasa por RLS.
 */
export async function renovarSesion(peticion: NextRequest, url: string, clavePublicable: string) {
  let respuesta = NextResponse.next({ request: peticion });

  const supabase = createServerClient(url, clavePublicable, {
    cookies: {
      getAll() {
        return peticion.cookies.getAll();
      },
      setAll(lista) {
        for (const { name, value } of lista) peticion.cookies.set(name, value);
        respuesta = NextResponse.next({ request: peticion });
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
      },
    },
  });

  // getUser valida el token contra Supabase Auth; no se confía en la cookie sin verificar.
  const { data } = await supabase.auth.getUser();
  return { respuesta, haySesion: data.user !== null };
}
