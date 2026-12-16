import { chromium, type FullConfig } from "@playwright/test";

// Se ejecuta una vez antes de las pruebas. El servidor de desarrollo compila cada ruta la primera
// vez que se pide; si eso ocurre mientras las pruebas corren en paralelo, fallan por tiempo y no
// por el producto. Aquí se visita cada ruta una vez, con una cuenta de ejemplo, para dejarlas listas.
// No modifica datos: solo inicia sesión y abre páginas.
export default async function calentar(config: FullConfig) {
  // Con Supabase no hay cuentas de ejemplo ni rutas de tienda que calentar.
  if (process.env.E2E_SUPABASE) return;

  const baseURL = config.projects[0]?.use.baseURL ?? "http://localhost:3000";
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ baseURL });
  pagina.setDefaultTimeout(60_000);
  pagina.setDefaultNavigationTimeout(60_000);

  try {
    for (const ruta of ["/", "/registro", "/tienda/andamio-sur", "/tienda/no-existe", "/login"]) {
      await pagina.goto(ruta);
    }
    await pagina.getByLabel("Correo").fill("ana@ejemplo.test");
    await pagina.getByLabel("Contraseña").fill("demo2026x");
    await pagina.getByRole("button", { name: "Iniciar sesión" }).click();
    await pagina.waitForURL("/");

    for (const ruta of ["/cuenta", "/tienda/nueva", "/tienda/andamio-sur/panel", "/tienda/andamio-sur/panel/equipo"]) {
      await pagina.goto(ruta);
    }
  } finally {
    await navegador.close();
  }
}
