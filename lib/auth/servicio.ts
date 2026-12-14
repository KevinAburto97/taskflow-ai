import { esquemaInicioSesion, esquemaRegistro } from "./esquemas";
import { destinoSeguro } from "./rutas";

// Registro, inicio y cierre de sesión (spec H-01). Recibe el cliente de Supabase por parámetro
// para poder probarse con uno falso. No son acciones de servidor: esas están en app/(auth)/acciones.ts.

export const MENSAJE_CREDENCIALES = "Correo o contraseña incorrectos";
export const MENSAJE_CORREO_EN_USO = "No pudimos completar el registro. Si ya tienes una cuenta, inicia sesión.";
export const MENSAJE_FALLO = "No pudimos completar la operación. Inténtalo de nuevo.";
export const MENSAJE_DEMASIADOS_INTENTOS = "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.";
export const MENSAJE_SIN_SUPABASE = "El inicio de sesión necesita DATOS_MODO=supabase";

interface ErrorAuth {
  message: string;
  code?: string;
  status?: number;
}
interface RespuestaSesion {
  data: { session: unknown };
  error: ErrorAuth | null;
}

/** La parte de Supabase Auth que usa esta historia. El cliente real la cumple. */
export interface ClienteAuth {
  auth: {
    signUp(credenciales: { email: string; password: string }): Promise<RespuestaSesion>;
    signInWithPassword(credenciales: { email: string; password: string }): Promise<RespuestaSesion>;
    signOut(): Promise<{ error: ErrorAuth | null }>;
  };
}

export interface DependenciasAuth {
  /** false cuando no hay autenticación (modo memoria en producción): se avisa y no se crea el cliente. */
  disponible: boolean;
  /** Se llama solo cuando hace falta. Devuelve el cliente de Supabase o el del modo demostración. */
  obtenerCliente: () => Promise<ClienteAuth>;
  /** Tiempo máximo de espera al servicio, en milisegundos. Por defecto, 10 s. */
  limiteMs?: number;
}

export interface EntradaAuth {
  correo: unknown;
  contrasena: unknown;
  siguiente?: string | null;
}

type Campo = "correo" | "contrasena";

export type ResultadoAuth =
  | { ok: true; destino: string }
  | { ok: false; errores?: Partial<Record<Campo, string>>; mensaje?: string; correo?: string };

// El correo vuelve al formulario para no obligar a escribirlo otra vez. La contraseña, nunca.
const correoEscrito = (entrada: EntradaAuth) => (typeof entrada.correo === "string" ? entrada.correo.trim() : "");

function erroresPorCampo(issues: readonly { path: readonly PropertyKey[]; message: string }[]) {
  const errores: Partial<Record<Campo, string>> = {};
  for (const issue of issues) {
    const campo = issue.path[0];
    // Solo el primer error de cada campo: es el que la persona tiene que corregir primero.
    if ((campo === "correo" || campo === "contrasena") && !errores[campo]) errores[campo] = issue.message;
  }
  return errores;
}

const CODIGOS_CORREO_EN_USO = new Set(["user_already_exists", "email_exists"]);
const LIMITE_POR_DEFECTO_MS = 10_000;

const esLimiteDeIntentos = (error: ErrorAuth) => error.status === 429 || /^over_.*rate_limit$/.test(error.code ?? "");

/** Espera al servicio como máximo `ms`; si no responde, falla para mostrar el mensaje de error en vez de quedarse cargando. */
export async function conLimite<T>(tarea: () => Promise<T>, ms = LIMITE_POR_DEFECTO_MS): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const vencimiento = new Promise<never>((_, rechazar) => {
    reloj = setTimeout(() => rechazar(new Error("El servicio no respondió a tiempo")), ms);
  });
  try {
    return await Promise.race([tarea(), vencimiento]);
  } finally {
    clearTimeout(reloj);
  }
}

function mensajeDeError(error: ErrorAuth, porDefecto: string): string {
  return esLimiteDeIntentos(error) ? MENSAJE_DEMASIADOS_INTENTOS : porDefecto;
}

export async function registrar(entrada: EntradaAuth, deps: DependenciasAuth): Promise<ResultadoAuth> {
  const correo = correoEscrito(entrada);
  if (!deps.disponible) return { ok: false, mensaje: MENSAJE_SIN_SUPABASE, correo };

  const datos = esquemaRegistro.safeParse(entrada);
  if (!datos.success) return { ok: false, errores: erroresPorCampo(datos.error.issues), correo };

  try {
    const { data, error } = await conLimite(async () => {
      const cliente = await deps.obtenerCliente();
      return cliente.auth.signUp({ email: datos.data.correo, password: datos.data.contrasena });
    }, deps.limiteMs);
    if (error) {
      const mensaje = CODIGOS_CORREO_EN_USO.has(error.code ?? "") ? MENSAJE_CORREO_EN_USO : mensajeDeError(error, MENSAJE_FALLO);
      return { ok: false, mensaje, correo };
    }
    // Sin sesión no hay registro completo (regla 3): no se da por bueno.
    if (!data.session) return { ok: false, mensaje: MENSAJE_FALLO, correo };
    return { ok: true, destino: destinoSeguro(entrada.siguiente) };
  } catch {
    return { ok: false, mensaje: MENSAJE_FALLO, correo };
  }
}

export async function iniciarSesion(entrada: EntradaAuth, deps: DependenciasAuth): Promise<ResultadoAuth> {
  const correo = correoEscrito(entrada);
  if (!deps.disponible) return { ok: false, mensaje: MENSAJE_SIN_SUPABASE, correo };

  const datos = esquemaInicioSesion.safeParse(entrada);
  if (!datos.success) return { ok: false, errores: erroresPorCampo(datos.error.issues), correo };

  try {
    const { data, error } = await conLimite(async () => {
      const cliente = await deps.obtenerCliente();
      return cliente.auth.signInWithPassword({ email: datos.data.correo, password: datos.data.contrasena });
    }, deps.limiteMs);
    if (error) {
      // El mismo mensaje si el correo no existe o si la contraseña está mal (regla 6).
      const mensaje = error.code === "invalid_credentials" ? MENSAJE_CREDENCIALES : mensajeDeError(error, MENSAJE_FALLO);
      return { ok: false, mensaje, correo };
    }
    if (!data.session) return { ok: false, mensaje: MENSAJE_FALLO, correo };
    return { ok: true, destino: destinoSeguro(entrada.siguiente) };
  } catch {
    return { ok: false, mensaje: MENSAJE_FALLO, correo };
  }
}

export async function cerrarSesion(deps: DependenciasAuth): Promise<ResultadoAuth> {
  if (!deps.disponible) return { ok: true, destino: "/" };
  try {
    const { error } = await conLimite(async () => {
      const cliente = await deps.obtenerCliente();
      return cliente.auth.signOut();
    }, deps.limiteMs);
    return error ? { ok: false, mensaje: MENSAJE_FALLO } : { ok: true, destino: "/" };
  } catch {
    return { ok: false, mensaje: MENSAJE_FALLO };
  }
}
