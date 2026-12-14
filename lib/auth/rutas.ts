// Rutas que exigen sesión (spec H-01, regla 8). Cada historia agrega aquí las suyas.
export const RUTAS_PROTEGIDAS: readonly string[] = ["/cuenta", "/tienda/nueva"];

// Zona de panel de una tienda (spec H-02, regla 14): /tienda/<identificador>/panel y lo que cuelgue.
// La página pública /tienda/<identificador> no exige sesión.
const ZONA_DE_PANEL = /^\/tienda\/[^/]+\/panel(?:\/|$)/;

/** Cookie de sesión del modo demostración (DATOS_MODO=memoria en desarrollo). */
export const COOKIE_SESION_DEMO = "tf_sesion_demo";

/** true si la ruta exige sesión: coincide con una ruta protegida o cuelga de ella. */
export function esRutaProtegida(ruta: string): boolean {
  return RUTAS_PROTEGIDAS.some((base) => ruta === base || ruta.startsWith(`${base}/`)) || ZONA_DE_PANEL.test(ruta);
}

/** Dirección de inicio de sesión que recuerda de dónde venía la persona. */
export function rutaDeLogin(origen: string): string {
  return `/login?siguiente=${encodeURIComponent(origen)}`;
}

/**
 * Devuelve `siguiente` solo si es una ruta interna; si no, "/".
 * Evita que un enlace a /login redirija a otro sitio después de iniciar sesión.
 */
export function destinoSeguro(siguiente: string | null | undefined): string {
  if (typeof siguiente !== "string") return "/";
  const esInterna = siguiente.startsWith("/") && !siguiente.startsWith("//");
  // Los navegadores tratan "\" como "/" y descartan saltos de línea: ambos sirven para disfrazar "//".
  const tieneTrampa = /[\\\u0000-\u001f\u007f]/.test(siguiente);
  return esInterna && !tieneTrampa ? siguiente : "/";
}
