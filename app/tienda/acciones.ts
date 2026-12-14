"use server";

import { redirect } from "next/navigation";
import { rutaDeLogin } from "@/lib/auth/rutas";
import { MENSAJE_FALLO } from "@/lib/auth/servicio";
import { usuarioActual } from "@/lib/auth/sesion";
import { repositorioTiendas } from "@/lib/tiendas/repositorio";
import { crearTienda, type ResultadoCrearTienda } from "@/lib/tiendas/servicio";

// Acción de servidor de la spec H-02. Es delgada a propósito: la lógica y sus pruebas están en
// lib/tiendas/servicio.ts. Aquí solo se comprueba la sesión, se elige el repositorio y se redirige.

export type EstadoTienda = Extract<ResultadoCrearTienda, { ok: false; sinSesion?: undefined }> | null;

export async function accionCrearTienda(_previo: EstadoTienda, formulario: FormData): Promise<EstadoTienda> {
  let resultado: ResultadoCrearTienda;
  try {
    // La sesión pudo vencer con el formulario abierto (C14).
    if (!(await usuarioActual())) resultado = { ok: false, sinSesion: true };
    else {
      resultado = await crearTienda(
        { nombre: formulario.get("nombre"), slug: formulario.get("slug") },
        { repositorio: await repositorioTiendas() },
      );
    }
  } catch {
    // Configuración inválida o servicio caído: mensaje de fallo, no un error 500.
    return { ok: false, mensaje: MENSAJE_FALLO };
  }

  // redirect() lanza, por eso va fuera del try.
  if (resultado.ok) redirect(resultado.destino);
  if (resultado.sinSesion) redirect(rutaDeLogin("/tienda/nueva"));
  return resultado;
}
