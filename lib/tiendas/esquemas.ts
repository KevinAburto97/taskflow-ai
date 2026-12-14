import { z } from "zod";

// Validación de la spec H-02 (reglas 3 a 6). Puro: lo usan el servidor y la vista previa del formulario.

export const SLUGS_RESERVADOS: readonly string[] = ["nueva"];

/**
 * Convierte lo que la persona escribe en un identificador de dirección (regla 4):
 * minúsculas, sin tildes, lo que no sea letra o número pasa a guion, y sin guiones repetidos ni en los extremos.
 */
export function convertirSlug(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // tildes y la virgulilla de la ñ
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const LARGO_NOMBRE = "El nombre debe tener entre 2 y 80 caracteres";
const LARGO_SLUG = "El identificador debe tener entre 3 y 40 caracteres, entre letras, números y guiones";

// Un campo ausente (null o undefined) se trata como vacío.
const texto = z.preprocess((valor) => valor ?? "", z.string());

export const esquemaTienda = z.object({
  nombre: texto.pipe(z.string().trim().min(1, "Escribe el nombre de la tienda").min(2, LARGO_NOMBRE).max(80, LARGO_NOMBRE)),
  slug: texto.pipe(
    z
      .string()
      .trim()
      .min(1, "Escribe un identificador para la dirección de tu tienda")
      .transform(convertirSlug)
      .pipe(
        z
          .string()
          .min(3, LARGO_SLUG) // incluye el caso en que la conversión deja el texto vacío
          .max(40, LARGO_SLUG)
          .refine((v) => !SLUGS_RESERVADOS.includes(v), "Ese identificador está reservado. Prueba con otro."),
      ),
  ),
});
