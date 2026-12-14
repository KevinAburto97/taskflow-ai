import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // "server-only" solo existe dentro de Next.js; en las pruebas es un módulo vacío
      "server-only": fileURLToPath(new URL("./tests/soporte/vacio.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // margen para máquinas lentas o CI con carga (las pruebas usan modelos falsos, no red)
    testTimeout: 20_000,
    include: ["tests/**/*.test.ts", "evals/**/*.test.ts"],
    exclude: ["e2e/**", "node_modules/**", "mcp/**"],
    // Las pruebas nunca llaman a un modelo real: si alguien olvida el mock, falla rápido.
    env: { MODELO_CHAT: "falso:guionado", GOOGLE_API_KEY: "", OPENROUTER_API_KEY: "" },
  },
});
