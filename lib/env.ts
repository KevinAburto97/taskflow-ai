import { z } from "zod";

// Variables de entorno validadas con Zod. Si falta algo, el error dice qué y por qué.
// Las claves solo se leen en el servidor: nunca importes este archivo desde un componente "use client".

const vacioEsIndefinido = (v: unknown) => (v === "" ? undefined : v);
const textoOpcional = z.preprocess(vacioEsIndefinido, z.string().min(1).optional());

export const esquemaEnv = z
  .object({
    DATOS_MODO: z.preprocess(vacioEsIndefinido, z.enum(["memoria", "supabase"]).default("memoria")),
    NEXT_PUBLIC_SUPABASE_URL: z.preprocess(vacioEsIndefinido, z.url().optional()),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: textoOpcional,
    SUPABASE_SECRET_KEY: textoOpcional,
    MODELO_CHAT: z.preprocess(vacioEsIndefinido, z.string().default("google-genai:gemini-3.5-flash-lite")),
    MODELO_RESPALDO: textoOpcional,
    GOOGLE_API_KEY: textoOpcional,
    OPENROUTER_API_KEY: textoOpcional,
  })
  .refine((e) => e.DATOS_MODO !== "supabase" || (e.NEXT_PUBLIC_SUPABASE_URL && e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY), {
    message: "DATOS_MODO=supabase necesita NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    path: ["DATOS_MODO"],
  });

export type Env = z.infer<typeof esquemaEnv>;

/** Lee y valida el entorno. Recibe el objeto para poder probarlo sin tocar process.env. */
export function leerEnv(fuente: Record<string, string | undefined> = process.env): Env {
  const resultado = esquemaEnv.safeParse(fuente);
  if (!resultado.success) {
    const detalle = resultado.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Configuración inválida (.env.local): ${detalle}`);
  }
  return resultado.data;
}
