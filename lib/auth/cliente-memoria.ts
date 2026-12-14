import type { AlmacenMemoria, UsuarioMemoria } from "@/lib/repositorio/memoria";
import { COOKIE_SESION_DEMO } from "./rutas";
import type { ClienteAuth } from "./servicio";

// Cliente de autenticación del modo demostración. Tiene la misma forma que el de Supabase y
// responde con los mismos códigos de error, así el servicio (lib/auth/servicio.ts) no distingue cuál usa.

/** Lo mínimo que se necesita de las cookies; en la aplicación lo cumple `cookies()` de Next. */
export interface CookiesSesion {
  get(nombre: string): string | undefined;
  set(nombre: string, valor: string): void;
  delete(nombre: string): void;
}

export function usuarioDeCookies(almacen: AlmacenMemoria, cookies: CookiesSesion): UsuarioMemoria | null {
  return almacen.usuarioDeSesion(cookies.get(COOKIE_SESION_DEMO));
}

export function crearClienteMemoria(almacen: AlmacenMemoria, cookies: CookiesSesion): ClienteAuth {
  const abrir = (usuario: UsuarioMemoria) => {
    // Una sola sesión por navegador: la anterior deja de valer.
    almacen.cerrarSesion(cookies.get(COOKIE_SESION_DEMO));
    cookies.set(COOKIE_SESION_DEMO, almacen.abrirSesion(usuario.id));
    return { data: { session: { usuario } }, error: null };
  };

  return {
    auth: {
      async signUp({ email, password }) {
        const usuario = almacen.crearUsuario(email, password);
        if (!usuario) {
          return { data: { session: null }, error: { message: "User already registered", code: "user_already_exists", status: 422 } };
        }
        return abrir(usuario);
      },
      async signInWithPassword({ email, password }) {
        const usuario = almacen.verificar(email, password);
        if (!usuario) {
          return { data: { session: null }, error: { message: "Invalid login credentials", code: "invalid_credentials", status: 400 } };
        }
        return abrir(usuario);
      },
      async signOut() {
        almacen.cerrarSesion(cookies.get(COOKIE_SESION_DEMO));
        cookies.delete(COOKIE_SESION_DEMO);
        return { error: null };
      },
    },
  };
}
