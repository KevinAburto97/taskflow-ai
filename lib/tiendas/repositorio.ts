import "server-only";
import { modoActual, usuarioActual } from "@/lib/auth/sesion";
import { almacenDemo } from "@/lib/repositorio/memoria";
import { crearRepositorioMemoria } from "@/lib/repositorio/tiendas-memoria";
import type { RepositorioEquipo, RepositorioTiendas } from "./tipos";

/**
 * Repositorio de tiendas para la persona con sesión (o para un visitante).
 * Hoy solo existe en modo demostración; en los demás modos devuelve null (spec H-02, limitación temporal).
 * El repositorio de Supabase se enchufa aquí: ver docs/pendientes-base-de-datos.md.
 */
export async function repositorioTiendas(): Promise<(RepositorioTiendas & RepositorioEquipo) | null> {
  if (modoActual() !== "demo") return null;
  const usuario = await usuarioActual();
  return crearRepositorioMemoria(almacenDemo(), usuario?.id ?? null);
}
