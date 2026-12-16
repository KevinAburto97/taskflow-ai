import { defineConfig, devices } from "@playwright/test";

// E2E con Playwright. Instala el navegador una vez: npx playwright install chromium
// En local levanta "npm run dev"; en CI se puede apuntar a una vista previa con E2E_URL.
// Por defecto la aplicación corre en modo memoria (modo demostración, sin Docker).
// Con E2E_SUPABASE=1 usa la base local (supabase start) y los flujos de cuenta corren contra Supabase Auth.
const urlBase = process.env.E2E_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  // Visita cada ruta una vez antes de empezar, para que el servidor de desarrollo ya las tenga compiladas.
  globalSetup: "./e2e/calentamiento.ts",
  fullyParallel: true,
  // Dos a la vez: con más, el servidor de desarrollo se satura y algunos envíos de formulario no surten efecto.
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // El servidor de desarrollo compila cada ruta la primera vez que se pide: con los 5 s por defecto,
  // la primera corrida tras arrancar fallaba por tiempo y no por el producto.
  expect: { timeout: 15_000 },
  use: { baseURL: urlBase, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_URL
    ? undefined
    : {
        command: "npm run dev",
        url: urlBase,
        reuseExistingServer: !process.env.CI,
        env: { DATOS_MODO: process.env.E2E_SUPABASE ? "supabase" : "memoria" },
        timeout: 120_000,
      },
});
