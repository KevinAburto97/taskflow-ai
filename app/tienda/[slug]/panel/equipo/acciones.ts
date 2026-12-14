"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { rutaDeLogin } from "@/lib/auth/rutas";
import { MENSAJE_FALLO } from "@/lib/auth/servicio";
import { usuarioActual } from "@/lib/auth/sesion";
import { claveDeAviso } from "@/lib/tiendas/avisos-equipo";
import { convertirSlug } from "@/lib/tiendas/esquemas";
import { repositorioTiendas } from "@/lib/tiendas/repositorio";
import { rutaDePanel } from "@/lib/tiendas/servicio";
import {
  agregarMiembro,
  cambiarRol,
  quitarMiembro,
  type DependenciasEquipo,
  type ResultadoEquipo,
} from "@/lib/tiendas/servicio-equipo";

// Acciones de servidor de la spec H-03. Son delgadas a propósito: la lógica y sus pruebas están en
// lib/tiendas/servicio-equipo.ts. Aquí se comprueba la sesión, se elige el repositorio y se redirige.
// Los permisos los aplica el repositorio en cada llamada: una acción enviada a mano no se los salta.

export type EstadoEquipo = Extract<ResultadoEquipo, { ok: false; sinSesion?: undefined }> | null;

// El identificador llega en un campo oculto del formulario: se limpia antes de usarlo en una dirección.
const slugDe = (formulario: FormData) => convertirSlug(String(formulario.get("slug") ?? ""));
const rutaDeEquipo = (slug: string) => `${rutaDePanel(slug)}/equipo`;

/** Ejecuta una operación del servicio con la sesión comprobada. Nunca lanza: un error inesperado es un fallo. */
async function conSesion(operacion: (deps: DependenciasEquipo) => Promise<ResultadoEquipo>): Promise<ResultadoEquipo> {
  try {
    // La sesión pudo vencer con la pantalla abierta (C12).
    if (!(await usuarioActual())) return { ok: false, sinSesion: true };
    return await operacion({ repositorio: await repositorioTiendas() });
  } catch {
    return { ok: false, mensaje: MENSAJE_FALLO };
  }
}

export async function accionAgregarMiembro(_previo: EstadoEquipo, formulario: FormData): Promise<EstadoEquipo> {
  const slug = slugDe(formulario);
  const resultado = await conSesion((deps) =>
    agregarMiembro({ slug, correo: formulario.get("correo"), rol: formulario.get("rol") }, deps),
  );
  // redirect() lanza, por eso va fuera de cualquier try.
  if (!resultado.ok && resultado.sinSesion) redirect(rutaDeLogin(rutaDeEquipo(slug)));
  if (!resultado.ok) return resultado;
  revalidatePath(rutaDeEquipo(slug));
  return null;
}

/** Vuelve a la pantalla del equipo; si la operación falló, con la clave del aviso. */
function volverAlEquipo(slug: string, resultado: ResultadoEquipo): never {
  if (resultado.ok) {
    revalidatePath(rutaDeEquipo(slug));
    redirect(rutaDeEquipo(slug));
  }
  if (resultado.sinSesion) redirect(rutaDeLogin(rutaDeEquipo(slug)));
  redirect(`${rutaDeEquipo(slug)}?aviso=${claveDeAviso(resultado.mensaje)}`);
}

export async function accionCambiarRol(formulario: FormData): Promise<void> {
  const slug = slugDe(formulario);
  const resultado = await conSesion((deps) =>
    cambiarRol({ slug, usuarioId: formulario.get("usuarioId"), rol: formulario.get("rol") }, deps),
  );
  volverAlEquipo(slug, resultado);
}

export async function accionQuitarMiembro(formulario: FormData): Promise<void> {
  const slug = slugDe(formulario);
  const resultado = await conSesion((deps) => quitarMiembro({ slug, usuarioId: formulario.get("usuarioId") }, deps));
  volverAlEquipo(slug, resultado);
}
