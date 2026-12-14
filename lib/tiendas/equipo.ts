import { z } from "zod";
import { esquemaCorreo } from "@/lib/auth/esquemas";
import type { Rol } from "./tipos";

// Reglas y validación del equipo de una tienda (spec H-03). Puro: sin React ni acceso a datos.

/** Roles que se pueden asignar desde la pantalla del equipo (regla 6). `duena` no se asigna. */
export const ROLES_ASIGNABLES = ["admin", "vendedor", "cliente"] as const;
export type RolAsignable = (typeof ROLES_ASIGNABLES)[number];

/** Roles que gestionan el equipo: ver la lista, agregar, cambiar roles y quitar (regla 1). */
export const ROLES_DE_EQUIPO: readonly Rol[] = ["duena", "admin"];

export const gestionaEquipo = (rol: Rol): boolean => ROLES_DE_EQUIPO.includes(rol);

export const MENSAJE_ROL_INVALIDO = "Elige un rol válido";

const rol = z.enum(ROLES_ASIGNABLES, { error: MENSAJE_ROL_INVALIDO });

export const esquemaAgregarMiembro = z.object({
  correo: esquemaCorreo, // el mismo de H-01: sin espacios en los extremos y en minúsculas
  rol,
});

export const esquemaCambiarRol = z.object({
  usuarioId: z.string().min(1),
  rol,
});
