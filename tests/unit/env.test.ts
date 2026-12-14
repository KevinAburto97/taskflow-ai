import { describe, expect, it } from "vitest";
import { leerEnv } from "@/lib/env";

describe("leerEnv", () => {
  it("usa valores por defecto seguros", () => {
    const env = leerEnv({});
    expect(env.DATOS_MODO).toBe("memoria");
    expect(env.MODELO_CHAT).toBe("google-genai:gemini-3.5-flash-lite");
  });

  it("trata las variables vacías como ausentes", () => {
    expect(leerEnv({ GOOGLE_API_KEY: "" }).GOOGLE_API_KEY).toBeUndefined();
  });

  it("exige URL y clave publicable cuando los datos van a Supabase", () => {
    expect(() => leerEnv({ DATOS_MODO: "supabase" })).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    const env = leerEnv({
      DATOS_MODO: "supabase",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_demo",
    });
    expect(env.DATOS_MODO).toBe("supabase");
  });
});
