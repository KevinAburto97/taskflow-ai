import { describe, expect, it } from "vitest";
import { modoDeAutenticacion } from "@/lib/auth/modo";

describe("modoDeAutenticacion", () => {
  it("con Supabase usa Supabase, en desarrollo y en producción", () => {
    expect(modoDeAutenticacion("supabase", "development")).toBe("supabase");
    expect(modoDeAutenticacion("supabase", "production")).toBe("supabase");
  });

  it("en memoria y en desarrollo o pruebas usa el modo demostración (regla 13)", () => {
    expect(modoDeAutenticacion("memoria", "development")).toBe("demo");
    expect(modoDeAutenticacion("memoria", "test")).toBe("demo");
    expect(modoDeAutenticacion("memoria", undefined)).toBe("demo");
  });

  it("en memoria y en producción no hay autenticación (C12, regla 15)", () => {
    expect(modoDeAutenticacion("memoria", "production")).toBe("ninguno");
  });
});
