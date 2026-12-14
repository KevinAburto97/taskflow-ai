import { MENSAJE_FALLO, conLimite } from "@/lib/auth/servicio";
import { convertirSlug, esquemaTienda } from "./esquemas";
import type { RepositorioTiendas } from "./tipos";

// Crear una tienda (spec H-02). Recibe el repositorio por parámetro para poder probarse con uno falso.
// No es una acción de servidor: esa está en app/tienda/acciones.ts.

export const MENSAJE_SLUG_EN_USO = "Ese identificador ya está en uso. Prueba con otro.";
export const MENSAJE_YA_TIENES_TIENDA = "Ya tienes una tienda";
export const MENSAJE_SIN_BASE = "Crear una tienda con Supabase todavía no está disponible";

export interface EntradaTienda {
  nombre: unknown;
  slug: unknown;
}

export interface DependenciasTienda {
  /** null cuando el modo de datos todavía no tiene repositorio de tiendas (spec H-02, limitación temporal). */
  repositorio: RepositorioTiendas | null;
  /** Tiempo máximo de espera para toda la operación, en milisegundos. Por defecto, 10 s (regla 18). */
  limiteMs?: number;
}

type Campo = "nombre" | "slug";
type Valores = { nombre: string; slug: string };

export type ResultadoCrearTienda =
  | { ok: true; destino: string }
  | { ok: false; sinSesion: true }
  | { ok: false; sinSesion?: undefined; errores?: Partial<Record<Campo, string>>; mensaje?: string; valores?: Valores };

export const rutaDePanel = (slug: string) => `/tienda/${slug}/panel`;
export const rutaPublica = (slug: string) => `/tienda/${slug}`;

// Lo que vuelve al formulario tras un error: el nombre sin espacios en los extremos y el identificador ya convertido (regla 8).
function valoresEscritos(entrada: EntradaTienda): Valores {
  return {
    nombre: typeof entrada.nombre === "string" ? entrada.nombre.trim() : "",
    slug: typeof entrada.slug === "string" ? convertirSlug(entrada.slug) : "",
  };
}

export async function crearTienda(entrada: EntradaTienda, deps: DependenciasTienda): Promise<ResultadoCrearTienda> {
  const valores = valoresEscritos(entrada);
  const { repositorio } = deps;
  if (!repositorio) return { ok: false, mensaje: MENSAJE_SIN_BASE, valores };

  const validacion = esquemaTienda.safeParse(entrada);
  if (!validacion.success) {
    const errores: Partial<Record<Campo, string>> = {};
    for (const issue of validacion.error.issues) {
      const campo = issue.path[0];
      // Solo el primer error de cada campo: es el que la persona tiene que corregir primero.
      if ((campo === "nombre" || campo === "slug") && !errores[campo]) errores[campo] = issue.message;
    }
    return { ok: false, errores, valores };
  }

  try {
    // Un solo límite para las dos consultas (regla 18).
    return await conLimite<ResultadoCrearTienda>(async () => {
      // Regla 9: una sola tienda como dueña. Si no se puede saber, no se crea.
      const mias = await repositorio.misTiendas();
      if (mias.some((t) => t.rol === "duena")) return { ok: false, mensaje: MENSAJE_YA_TIENES_TIENDA, valores };

      const resultado = await repositorio.crear(validacion.data);
      if (resultado.ok) return { ok: true, destino: rutaDePanel(resultado.tienda.slug) };
      if (resultado.motivo === "sin_sesion") return { ok: false, sinSesion: true };
      if (resultado.motivo === "slug_en_uso") return { ok: false, errores: { slug: MENSAJE_SLUG_EN_USO }, valores };
      return { ok: false, mensaje: MENSAJE_FALLO, valores };
    }, deps.limiteMs);
  } catch {
    // Sin detalle técnico (regla 18).
    return { ok: false, mensaje: MENSAJE_FALLO, valores };
  }
}
