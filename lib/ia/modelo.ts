import "server-only";
import { initChatModel } from "langchain";
import { parsearModelo, type ConfigModelo } from "./config-modelo";

const OPENROUTER_URL = "https://openrouter.ai/api/v1";

/** Crea el modelo de chat del producto con initChatModel. Solo en el servidor. */
export async function crearModeloChat(config: ConfigModelo) {
  switch (config.proveedor) {
    case "google-genai":
      return initChatModel(config.modelo, { modelProvider: "google-genai", apiKey: config.apiKey, temperature: 0 });
    case "openrouter":
      // OpenRouter expone una API compatible con OpenAI: mismo paquete, otra URL base.
      return initChatModel(config.modelo, {
        modelProvider: "openai",
        apiKey: config.apiKey,
        temperature: 0,
        configuration: { baseURL: OPENROUTER_URL },
      });
    case "falso":
      throw new Error("El modelo falso solo existe en las pruebas: inyecta uno con fakeModel()");
  }
}

/** Modelo principal según MODELO_CHAT. */
export function modeloDesdeEntorno(env: Record<string, string | undefined> = process.env) {
  return crearModeloChat(parsearModelo(env.MODELO_CHAT ?? "google-genai:gemini-3.5-flash-lite", env));
}
