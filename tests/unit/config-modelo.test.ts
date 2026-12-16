import { describe, expect, it } from "vitest";
import { parsearModelo } from "@/lib/ia/config-modelo";

describe("parsearModelo", () => {
  it.only("lee Gemini con su clave", () => {
    expect(parsearModelo("google-genai:gemini-3.5-flash-lite", { GOOGLE_API_KEY: "clave" })).toEqual({
      proveedor: "google-genai",
      modelo: "gemini-3.5-flash-lite",
      apiKey: "clave",
    });
  });

  it("acepta modelos de OpenRouter que llevan ':' en el nombre", () => {
    const config = parsearModelo("openrouter:meta-llama/llama-3.3-70b-instruct:free", { OPENROUTER_API_KEY: "k" });
    expect(config.modelo).toBe("meta-llama/llama-3.3-70b-instruct:free");
  });

  it("falla con un mensaje claro si falta la clave", () => {
    expect(() => parsearModelo("google-genai:gemini-3.5-flash-lite", {})).toThrow(/GOOGLE_API_KEY/);
  });

  it("rechaza proveedores que no existen y formatos sin ':'", () => {
    expect(() => parsearModelo("pago:modelo-caro", {})).toThrow(/no soportado/);
    expect(() => parsearModelo("gemini", {})).toThrow(/formato/);
  });

  it("el modelo falso no necesita clave", () => {
    expect(parsearModelo("falso:guionado").proveedor).toBe("falso");
  });
});
