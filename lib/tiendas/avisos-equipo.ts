import { MENSAJE_FALLO } from "@/lib/auth/servicio";
import { MENSAJE_ROL_INVALIDO } from "./equipo";
import { MENSAJE_ES_DUENA, MENSAJE_NO_ES_MIEMBRO } from "./servicio-equipo";

// Avisos que la pantalla del equipo muestra después de cambiar un rol o quitar a alguien (spec H-03).
// La dirección lleva la clave (`?aviso=duena`), nunca el texto: así nadie puede hacer que la
// página muestre un mensaje escrito por él.
// «Sin permiso» no está aquí a propósito: quien no gestiona el equipo recibe «no encontrada» (regla 4).

const AVISOS = {
  duena: MENSAJE_ES_DUENA,
  miembro: MENSAJE_NO_ES_MIEMBRO,
  rol: MENSAJE_ROL_INVALIDO,
  fallo: MENSAJE_FALLO,
} as const;

export type ClaveDeAviso = keyof typeof AVISOS;

const CLAVES = Object.keys(AVISOS) as ClaveDeAviso[];

/** La clave que viaja en la dirección para un mensaje del servicio. Lo que no se reconoce es un fallo. */
export function claveDeAviso(mensaje: string | undefined): ClaveDeAviso {
  return CLAVES.find((clave) => AVISOS[clave] === mensaje) ?? "fallo";
}

/** El texto de una clave leída de la dirección, o nada si la clave no existe. */
export function mensajeDeAviso(clave: unknown): string | undefined {
  return typeof clave === "string" && CLAVES.includes(clave as ClaveDeAviso) ? AVISOS[clave as ClaveDeAviso] : undefined;
}
