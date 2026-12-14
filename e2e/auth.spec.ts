import { expect, test } from "@playwright/test";

// Spec H-01 · Registro e inicio de sesión.
// Sin E2E_SUPABASE la aplicación corre en modo demostración (cuentas en memoria), sin Docker.
// Con E2E_SUPABASE=1 (y `supabase start`) los mismos flujos corren contra Supabase Auth.
const conSupabase = Boolean(process.env.E2E_SUPABASE);

test.describe("modo demostración (sin Supabase)", () => {
  test.skip(conSupabase, "Solo aplica sin Supabase");

  test("C15 · /login avisa del modo demostración y deja entrar con una cuenta de ejemplo", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Modo demostración, sin Supabase")).toBeVisible();
    await expect(page.getByText("ana@ejemplo.test y beto@ejemplo.test")).toBeVisible();

    await page.getByLabel("Correo").fill("ana@ejemplo.test");
    await page.getByLabel("Contraseña").fill("demo2026x");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL("/");
    await page.goto("/cuenta");
    await expect(page.getByText("ana@ejemplo.test")).toBeVisible();
  });

  test("C16 · una cookie de sesión inventada no da acceso", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "tf_sesion_demo", value: "inventada", url: baseURL! }]);
    await page.goto("/cuenta");
    await expect(page).toHaveURL("/login?siguiente=%2Fcuenta");
  });

  for (const ruta of ["/cuenta", "/tienda/nueva"]) {
    test(`C9 · ${ruta} sin sesión envía a /login con la ruta de origen`, async ({ page }) => {
      await page.goto(ruta);
      await expect(page).toHaveURL(`/login?siguiente=${encodeURIComponent(ruta)}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Iniciar sesión");
    });
  }
});

// Los mismos flujos valen para el modo demostración y para Supabase local.
test.describe("flujos de cuenta", () => {
  const contrasena = "obra2026x";
  const correoNuevo = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@ejemplo.test`;

  async function registrar(page: import("@playwright/test").Page, correo: string) {
    await page.goto("/registro");
    await page.getByLabel("Correo").fill(correo);
    await page.getByLabel("Contraseña").fill(contrasena);
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page).toHaveURL("/");
  }

  async function cerrarSesion(page: import("@playwright/test").Page) {
    await page.goto("/cuenta");
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL("/");
  }

  async function iniciarSesion(page: import("@playwright/test").Page, correo: string, clave: string) {
    await page.getByLabel("Correo").fill(correo);
    await page.getByLabel("Contraseña").fill(clave);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
  }

  test("C1, C3, C9 y C2 · registro, cierre de sesión e inicio de sesión", async ({ page }) => {
    const correo = correoNuevo();
    await registrar(page, correo);

    await page.goto("/cuenta");
    await expect(page.getByText(correo)).toBeVisible();
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL("/");
    // C3: sin sesión, la ruta protegida pide iniciar sesión
    await page.goto("/cuenta");
    await expect(page).toHaveURL("/login?siguiente=%2Fcuenta");

    // C9: al iniciar sesión vuelve a la ruta protegida de origen
    await iniciarSesion(page, correo, contrasena);
    await expect(page).toHaveURL("/cuenta");

    // C2: desde /login sin origen, llega a /
    await cerrarSesion(page);
    await page.goto("/login");
    await iniciarSesion(page, correo, contrasena);
    await expect(page).toHaveURL("/");
  });

  test("C4 · el mismo mensaje con contraseña incorrecta y con correo sin cuenta, y sin sesión", async ({ page }) => {
    const correo = correoNuevo();
    await registrar(page, correo);
    await cerrarSesion(page);

    for (const [c, clave] of [
      [correo, "incorrecta1"],
      [correoNuevo(), contrasena],
    ] as const) {
      await page.goto("/login");
      await iniciarSesion(page, c, clave);
      await expect(page.locator("form").getByRole("alert")).toHaveText("Correo o contraseña incorrectos");
      await page.goto("/cuenta");
      await expect(page).toHaveURL("/login?siguiente=%2Fcuenta");
    }
  });

  test("C7 · un correo que ya tiene cuenta no crea otra ni deja sesión", async ({ page }) => {
    const correo = correoNuevo();
    await registrar(page, correo);
    await cerrarSesion(page);

    await page.goto("/registro");
    await page.getByLabel("Correo").fill(correo.toUpperCase());
    await page.getByLabel("Contraseña").fill("otra2026x");
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText("No pudimos completar el registro. Si ya tienes una cuenta, inicia sesión.");
    await page.goto("/cuenta");
    await expect(page).toHaveURL("/login?siguiente=%2Fcuenta");

    // La contraseña original sigue siendo la válida
    await iniciarSesion(page, correo, contrasena);
    await expect(page).toHaveURL("/cuenta");
  });

  test("C5, C6 y C8 · cada error aparece en su campo y no hay sesión", async ({ page }) => {
    await page.goto("/registro");
    // Antes de enviar no hay ningún error
    await expect(page.locator("#correo-error")).toHaveCount(0);
    await expect(page.locator("#contrasena-error")).toHaveCount(0);

    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.locator("#correo-error")).toHaveText("Escribe tu correo");
    await expect(page.locator("#contrasena-error")).toHaveText("Escribe una contraseña");
    await expect(page.getByLabel("Correo")).toHaveAttribute("aria-invalid", "true");

    await page.getByLabel("Correo").fill("juan@");
    await page.getByLabel("Contraseña").fill("abcdefgh");
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.locator("#correo-error")).toHaveText("Escribe un correo válido, por ejemplo nombre@dominio.com");
    await expect(page.locator("#contrasena-error")).toHaveText("Usa entre 8 y 72 caracteres, con al menos una letra y un número");
    await expect(page.getByLabel("Contraseña")).toHaveAttribute("aria-invalid", "true");

    await page.goto("/cuenta");
    await expect(page).toHaveURL("/login?siguiente=%2Fcuenta");
  });
});
