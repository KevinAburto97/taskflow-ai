import { z } from "zod";

// Esquemas del registro y del inicio de sesión (spec H-01). Puros: sin React ni Supabase.

export const REGLA_CONTRASENA = "Usa entre 8 y 72 caracteres, con al menos una letra y un número";

// Un campo que no llega en el formulario (null o undefined) se trata como vacío.
const texto = z.preprocess((v) => (typeof v === "string" ? v : ""), z.string());

export const esquemaCorreo = texto.pipe(
  z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Escribe tu correo")
    .max(254, "El correo es demasiado largo")
    .pipe(z.email("Escribe un correo válido, por ejemplo nombre@dominio.com")),
);

export const esquemaRegistro = z.object({
  correo: esquemaCorreo,
  contrasena: texto.pipe(
    z
      .string()
      .min(1, "Escribe una contraseña")
      .min(8, REGLA_CONTRASENA)
      .max(72, REGLA_CONTRASENA)
      .regex(/\p{L}/u, REGLA_CONTRASENA) // cualquier letra, también ñ y tildes
      .regex(/[0-9]/, REGLA_CONTRASENA)
      // El límite del servicio es de 72 bytes: una ñ o una tilde ocupan dos.
      .refine((v) => new TextEncoder().encode(v).length <= 72, REGLA_CONTRASENA),
  ),
});

// Al iniciar sesión no se aplica la regla de formato: solo que no esté vacía.
export const esquemaInicioSesion = z.object({
  correo: esquemaCorreo,
  contrasena: texto.pipe(z.string().min(1, "Escribe tu contraseña")),
});

export type Credenciales = z.infer<typeof esquemaRegistro>;
