import { MENSAJE_FALLO, conLimite } from "@/lib/auth/servicio";
import { MENSAJE_ROL_INVALIDO, esquemaAgregarMiembro, esquemaCambiarRol } from "./equipo";
import type { MotivoEquipo, RepositorioEquipo, ResultadoDatosEquipo } from "./tipos";

// Agregar, cambiar el rol y quitar miembros (spec H-03). Recibe el repositorio por parámetro para
// poder probarse con uno falso. No son acciones de servidor: esas están en la carpeta de la pantalla.

export const MENSAJE_NO_REGISTRADA = "Esa persona no está registrada. Pídele que cree su cuenta primero.";
export const MENSAJE_YA_ES_MIEMBRO = "Esa persona ya es miembro de la tienda.";
export const MENSAJE_SIN_PERMISO = "No tienes permiso para gestionar el equipo de esta tienda";
export const MENSAJE_ES_DUENA = "La dueña de la tienda no se puede quitar ni cambiar de rol";
export const MENSAJE_NO_ES_MIEMBRO = "Esa persona no es miembro de la tienda";

export interface DependenciasEquipo {
  /** null cuando el modo de datos todavía no tiene repositorio (limitación temporal de la spec). */
  repositorio: RepositorioEquipo | null;
  /** Tiempo máximo de espera al servicio de datos, en milisegundos. Por defecto, 10 s. */
  limiteMs?: number;
}

type Campo = "correo" | "rol";
type Valores = { correo: string; rol: string };

export type ResultadoEquipo =
  | { ok: true }
  | { ok: false; sinSesion: true }
  | { ok: false; sinSesion?: undefined; errores?: Partial<Record<Campo, string>>; mensaje?: string; valores?: Valores };

// Los motivos que se muestran como aviso general. Los del campo del correo se tratan aparte.
const MENSAJE_DE: Partial<Record<MotivoEquipo, string>> = {
  sin_permiso: MENSAJE_SIN_PERMISO,
  es_duena: MENSAJE_ES_DUENA,
  no_es_miembro: MENSAJE_NO_ES_MIEMBRO,
};

/** Llama al repositorio con el límite de espera; un error o una demora se convierten en «fallo», sin detalle técnico. */
async function ejecutar(tarea: () => Promise<ResultadoDatosEquipo>, limiteMs?: number): Promise<ResultadoDatosEquipo> {
  try {
    return await conLimite(tarea, limiteMs);
  } catch {
    return { ok: false, motivo: "fallo" };
  }
}

export async function agregarMiembro(
  entrada: { slug: string; correo: unknown; rol: unknown },
  deps: DependenciasEquipo,
): Promise<ResultadoEquipo> {
  // Lo que vuelve al formulario tras un error (regla 19).
  const valores: Valores = {
    correo: typeof entrada.correo === "string" ? entrada.correo.trim() : "",
    rol: typeof entrada.rol === "string" ? entrada.rol : "",
  };
  const { repositorio } = deps;
  if (!repositorio) return { ok: false, mensaje: MENSAJE_FALLO, valores };

  const datos = esquemaAgregarMiembro.safeParse(entrada);
  if (!datos.success) {
    const errores: Partial<Record<Campo, string>> = {};
    for (const issue of datos.error.issues) {
      const campo = issue.path[0];
      if ((campo === "correo" || campo === "rol") && !errores[campo]) errores[campo] = issue.message;
    }
    return { ok: false, errores, valores };
  }

  const resultado = await ejecutar(() => repositorio.agregarMiembro(entrada.slug, datos.data.correo, datos.data.rol), deps.limiteMs);
  if (resultado.ok) return { ok: true };
  if (resultado.motivo === "sin_sesion") return { ok: false, sinSesion: true };
  if (resultado.motivo === "no_registrada") return { ok: false, errores: { correo: MENSAJE_NO_REGISTRADA }, valores };
  if (resultado.motivo === "ya_es_miembro") return { ok: false, errores: { correo: MENSAJE_YA_ES_MIEMBRO }, valores };
  return { ok: false, mensaje: MENSAJE_DE[resultado.motivo] ?? MENSAJE_FALLO, valores };
}

function traducir(resultado: ResultadoDatosEquipo): ResultadoEquipo {
  if (resultado.ok) return { ok: true };
  if (resultado.motivo === "sin_sesion") return { ok: false, sinSesion: true };
  return { ok: false, mensaje: MENSAJE_DE[resultado.motivo] ?? MENSAJE_FALLO };
}

export async function cambiarRol(
  entrada: { slug: string; usuarioId: unknown; rol: unknown },
  deps: DependenciasEquipo,
): Promise<ResultadoEquipo> {
  const { repositorio } = deps;
  if (!repositorio) return { ok: false, mensaje: MENSAJE_FALLO };

  const datos = esquemaCambiarRol.safeParse(entrada);
  if (!datos.success) {
    // Sin identificador de persona no hay a quién cambiar; con él, lo inválido es el rol.
    const faltaPersona = datos.error.issues.some((i) => i.path[0] === "usuarioId");
    return { ok: false, mensaje: faltaPersona ? MENSAJE_NO_ES_MIEMBRO : MENSAJE_ROL_INVALIDO };
  }
  return traducir(await ejecutar(() => repositorio.cambiarRol(entrada.slug, datos.data.usuarioId, datos.data.rol), deps.limiteMs));
}

export async function quitarMiembro(entrada: { slug: string; usuarioId: unknown }, deps: DependenciasEquipo): Promise<ResultadoEquipo> {
  const { repositorio } = deps;
  if (!repositorio) return { ok: false, mensaje: MENSAJE_FALLO };

  const { usuarioId } = entrada;
  if (typeof usuarioId !== "string" || usuarioId === "") return { ok: false, mensaje: MENSAJE_NO_ES_MIEMBRO };
  return traducir(await ejecutar(() => repositorio.quitarMiembro(entrada.slug, usuarioId), deps.limiteMs));
}
