export type ModoDeAutenticacion = "supabase" | "demo" | "ninguno";

/**
 * De dónde sale la autenticación (spec H-01, reglas 13 y 15):
 * - "supabase": Supabase Auth.
 * - "demo": cuentas en memoria, solo en desarrollo y pruebas.
 * - "ninguno": modo memoria en producción. No hay inicio de sesión, para que una versión
 *   desplegada no quede con cuentas de contraseña conocida.
 */
export function modoDeAutenticacion(datosModo: "memoria" | "supabase", nodeEnv: string | undefined): ModoDeAutenticacion {
  if (datosModo === "supabase") return "supabase";
  return nodeEnv === "production" ? "ninguno" : "demo";
}
