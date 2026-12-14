import "server-only";
import { cookies } from "next/headers";
import { leerEnv } from "@/lib/env";
import { almacenDemo } from "@/lib/repositorio/memoria";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { crearClienteMemoria, usuarioDeCookies, type CookiesSesion } from "./cliente-memoria";
import { modoDeAutenticacion, type ModoDeAutenticacion } from "./modo";
import type { ClienteAuth } from "./servicio";

// Punto único para saber quién tiene sesión y con qué cliente autenticar.
// Las páginas y las acciones usan esto y no preguntan por el modo de datos.

/** Modo de autenticación del entorno actual. NODE_ENV lo fija Next, por eso no pasa por leerEnv. */
export function modoActual(): ModoDeAutenticacion {
  return modoDeAutenticacion(leerEnv().DATOS_MODO, process.env.NODE_ENV);
}

async function cookiesDeSesion(): Promise<CookiesSesion> {
  const almacen = await cookies();
  return {
    get: (nombre) => almacen.get(nombre)?.value,
    // httpOnly: el código del navegador no puede leer la sesión.
    set: (nombre, valor) => void almacen.set(nombre, valor, { httpOnly: true, sameSite: "lax", path: "/" }),
    delete: (nombre) => void almacen.delete(nombre),
  };
}

/** Cliente de autenticación según el modo. Solo se llama cuando hay autenticación disponible. */
export async function clienteAuth(): Promise<ClienteAuth> {
  if (modoActual() === "supabase") return crearClienteServidor();
  return crearClienteMemoria(almacenDemo(), await cookiesDeSesion());
}

/** La persona con sesión, o null. Siempre se resuelve en el servidor. */
export async function usuarioActual(): Promise<{ id: string; correo: string } | null> {
  const modo = modoActual();
  if (modo === "ninguno") return null;
  if (modo === "demo") return usuarioDeCookies(almacenDemo(), await cookiesDeSesion());

  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  return data.user?.email ? { id: data.user.id, correo: data.user.email } : null;
}
