import { NextResponse, type NextRequest } from "next/server";
import { modoDeAutenticacion } from "@/lib/auth/modo";
import { COOKIE_SESION_DEMO, esRutaProtegida, rutaDeLogin } from "@/lib/auth/rutas";
import { leerEnv } from "@/lib/env";
import { renovarSesion } from "@/lib/supabase/proxy";

// Se ejecuta antes de cada ruta (spec H-01, regla 8): renueva la sesión y
// envía a /login a quien abre una ruta protegida sin sesión.
export async function proxy(peticion: NextRequest) {
  const { pathname, search } = peticion.nextUrl;
  const irALogin = () => NextResponse.redirect(new URL(rutaDeLogin(pathname + search), peticion.url));

  let respuesta = NextResponse.next({ request: peticion });
  let haySesion = false;

  try {
    const env = leerEnv();
    const modo = modoDeAutenticacion(env.DATOS_MODO, process.env.NODE_ENV);
    if (modo === "supabase" && env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
      ({ respuesta, haySesion } = await renovarSesion(peticion, env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY));
    } else if (modo === "demo") {
      // Modo demostración: aquí solo se comprueba que la cookie exista. Que sea auténtica lo valida
      // la página protegida con usuarioActual(), que es quien conoce las sesiones en memoria (regla 16).
      haySesion = Boolean(peticion.cookies.get(COOKIE_SESION_DEMO)?.value);
    }
  } catch {
    // Si la configuración es inválida o Supabase no responde, se trata como sin sesión: lo protegido sigue cerrado.
    haySesion = false;
  }

  // Una acción de servidor (formulario enviado) no se redirige aquí: el navegador espera la respuesta de
  // la acción, no una página, y una redirección la rompe. La acción comprueba la sesión por su cuenta
  // y envía a iniciar sesión (H-02 regla 10, H-03 C12).
  const esAccion = peticion.method === "POST" && peticion.headers.has("next-action");

  if (esRutaProtegida(pathname) && !haySesion && !esAccion) {
    const redireccion = irALogin();
    // Conserva las cookies que Supabase haya renovado o borrado en esta petición.
    for (const cookie of respuesta.cookies.getAll()) redireccion.cookies.set(cookie);
    return redireccion;
  }
  return respuesta;
}

export const config = {
  // Todo menos los archivos estáticos, las imágenes y la verificación de vida.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/salud|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
