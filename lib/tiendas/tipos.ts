// Tipos de las specs H-02 y H-03. Sin React y sin acceso a datos.
import type { RolAsignable } from "./equipo";

export type Rol = "duena" | "admin" | "vendedor" | "cliente";

/** Roles que entran al panel de una tienda (regla 11). */
export const ROLES_DE_PANEL: readonly Rol[] = ["duena", "admin", "vendedor"];

export const entraAlPanel = (rol: Rol): boolean => ROLES_DE_PANEL.includes(rol);

/** Cómo se muestra cada rol en pantalla. */
export const NOMBRE_DEL_ROL: Record<Rol, string> = { duena: "Dueña", admin: "Administración", vendedor: "Ventas", cliente: "Cliente" };

/** Lo que cualquiera puede ver de una tienda (regla 15). */
export interface TiendaPublica {
  nombre: string;
  slug: string;
}

export interface TiendaConRol extends TiendaPublica {
  id: string;
  rol: Rol;
}

/** Lo que el servicio y las páginas necesitan de los datos, siempre para la persona con sesión. */
export interface RepositorioTiendas {
  /** Crea la tienda y la membresía `duena` de quien tiene la sesión, juntas. */
  crear(datos: { nombre: string; slug: string }): Promise<
    { ok: true; tienda: TiendaPublica } | { ok: false; motivo: "slug_en_uso" | "sin_sesion" | "fallo" }
  >;
  /** Solo las tiendas de las que la persona con sesión es miembro. */
  misTiendas(): Promise<TiendaConRol[]>;
  /** Datos públicos de una tienda; null si no existe. No necesita sesión. */
  publicaPorSlug(slug: string): Promise<TiendaPublica | null>;
  /** La tienda con el rol de la persona con sesión; null si no es miembro o no existe. */
  miTiendaPorSlug(slug: string): Promise<TiendaConRol | null>;
}

// ---------- Equipo de la tienda (spec H-03) ----------

export interface Miembro {
  usuarioId: string;
  correo: string;
  rol: Rol;
}

export type MotivoEquipo =
  | "sin_sesion"
  | "sin_permiso" // no gestiona el equipo de esa tienda, o la tienda no existe
  | "no_registrada" // el correo no tiene cuenta
  | "ya_es_miembro"
  | "no_es_miembro" // la persona a cambiar o quitar no pertenece a la tienda
  | "es_duena" // se intentó cambiar o quitar a la dueña
  | "fallo";

export type ResultadoDatosEquipo = { ok: true } | { ok: false; motivo: MotivoEquipo };

/** Acceso a los datos del equipo. Siempre actúa en nombre de la persona con sesión y aplica sus permisos. */
export interface RepositorioEquipo {
  /** Los miembros de la tienda, con la dueña primero; null si la persona no gestiona esa tienda. */
  miembros(slug: string): Promise<Miembro[] | null>;
  agregarMiembro(slug: string, correo: string, rol: RolAsignable): Promise<ResultadoDatosEquipo>;
  cambiarRol(slug: string, usuarioId: string, rol: RolAsignable): Promise<ResultadoDatosEquipo>;
  quitarMiembro(slug: string, usuarioId: string): Promise<ResultadoDatosEquipo>;
}
