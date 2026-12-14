import { expect, test, type Page } from "@playwright/test";

// Spec H-02 · Crear mi tienda. Corre en modo demostración (datos en memoria), sin Docker.
// El servidor conserva los datos entre corridas: cada prueba registra una cuenta nueva y usa un
// identificador único. Solo se usa la cuenta de ejemplo de Ana para lo que no modifica datos.
test.skip(Boolean(process.env.E2E_SUPABASE), "H-02 todavía no trabaja con Supabase (limitación temporal de la spec)");

const contrasena = "obra2026x";
const unico = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

async function registrar(page: Page) {
  const correo = `e2e-${unico()}@ejemplo.test`;
  await page.goto("/registro");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill(contrasena);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL("/");
  return correo;
}

async function entrarComoAna(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Correo").fill("ana@ejemplo.test");
  await page.getByLabel("Contraseña").fill("demo2026x");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/");
}

async function crearTienda(page: Page, nombre: string, identificador: string) {
  await page.goto("/tienda/nueva");
  await page.getByLabel("Nombre de la tienda").fill(nombre);
  await page.getByLabel("Identificador").fill(identificador);
  await page.getByRole("button", { name: "Crear tienda" }).click();
}

test("C1 · una persona sin tienda la crea, queda como dueña y llega al panel", async ({ page }) => {
  await registrar(page);
  const slug = `maestro-${unico()}`;
  await crearTienda(page, "Ferretería El Maestro", slug);

  await expect(page).toHaveURL(`/tienda/${slug}/panel`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ferretería El Maestro");
  await expect(page.getByText("Tu rol: Dueña")).toBeVisible();
});

test("C2 · el identificador se convierte: mayúsculas, espacios, tildes y ñ", async ({ page }) => {
  await registrar(page);
  const sufijo = unico();
  await page.goto("/tienda/nueva");
  await page.getByLabel("Nombre de la tienda").fill("Ferretería Ñandú");
  await page.getByLabel("Identificador").fill(`  Ferretería_Ñandú ${sufijo}  `);
  // La vista previa muestra la dirección que resultará antes de enviar (regla 8).
  await expect(page.getByText(`Tu tienda quedará en /tienda/ferreteria-nandu-${sufijo}`)).toBeVisible();
  await page.getByRole("button", { name: "Crear tienda" }).click();

  await expect(page).toHaveURL(`/tienda/ferreteria-nandu-${sufijo}/panel`);
});

test("C3 · la página pública se ve sin sesión y una tienda que no existe da «no encontrada»", async ({ page }) => {
  const respuesta = await page.goto("/tienda/tienda-andina");
  expect(respuesta?.status()).toBe(200);
  await expect(page).toHaveURL("/tienda/tienda-andina");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tienda Andina");
  await expect(page.getByRole("link", { name: "Ir al panel" })).toHaveCount(0);

  const inexistente = await page.goto(`/tienda/no-existe-${unico()}`);
  expect(inexistente?.status()).toBe(404);
});

test("C4 · un identificador en uso muestra el error en su campo y no crea nada", async ({ page }) => {
  await registrar(page);
  await crearTienda(page, "Copia de Andina", "Tienda Andina");

  await expect(page).toHaveURL("/tienda/nueva");
  await expect(page.locator("#slug-error")).toHaveText("Ese identificador ya está en uso. Prueba con otro.");
  await expect(page.getByLabel("Identificador")).toHaveAttribute("aria-invalid", "true");
  // Los valores vuelven al formulario; el identificador, ya convertido.
  await expect(page.getByLabel("Nombre de la tienda")).toHaveValue("Copia de Andina");
  await expect(page.getByLabel("Identificador")).toHaveValue("tienda-andina");
  // Sigue sin tienda: /tienda/nueva le muestra el formulario en lugar de llevarla a un panel.
  await page.goto("/tienda/nueva");
  await expect(page.getByRole("button", { name: "Crear tienda" })).toBeVisible();
});

test("C5 y C16 · cada dueña entra a su panel y no al de otra tienda", async ({ page }) => {
  await registrar(page);
  const slug = `otra-${unico()}`;
  await crearTienda(page, "Otra tienda", slug);
  await expect(page).toHaveURL(`/tienda/${slug}/panel`);

  // C16 · la tienda recién creada ya tiene página pública, con el enlace al panel para su dueña.
  await page.goto(`/tienda/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Otra tienda");
  await expect(page.getByRole("link", { name: "Ir al panel" })).toBeVisible();

  // La dueña de la tienda nueva no entra al panel de Tienda Andina...
  const ajeno = await page.goto("/tienda/tienda-andina/panel");
  expect(ajeno?.status()).toBe(404);
  // ...y recibe lo mismo que con una tienda que no existe.
  const inexistente = await page.goto(`/tienda/no-existe-${unico()}/panel`);
  expect(inexistente?.status()).toBe(404);
  // Pero sí ve su página pública, sin enlace al panel.
  await page.goto("/tienda/tienda-andina");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tienda Andina");
  await expect(page.getByRole("link", { name: "Ir al panel" })).toHaveCount(0);

  // Ana entra al panel de Tienda Andina y no al de la tienda nueva.
  await page.context().clearCookies();
  await entrarComoAna(page);
  await page.goto("/tienda/tienda-andina/panel");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tienda Andina");
  await expect(page.getByText("Tu rol: Dueña")).toBeVisible();
  const deOtra = await page.goto(`/tienda/${slug}/panel`);
  expect(deOtra?.status()).toBe(404);
  // La página pública de la tienda nueva sí la ve, sin enlace al panel.
  await page.goto(`/tienda/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Otra tienda");
  await expect(page.getByRole("link", { name: "Ir al panel" })).toHaveCount(0);
});

test("C6 y C7 · nombre e identificador inválidos o vacíos muestran el error de cada campo", async ({ page }) => {
  await registrar(page);
  await crearTienda(page, "a", "a!");
  await expect(page.locator("#nombre-error")).toHaveText("El nombre debe tener entre 2 y 80 caracteres");
  await expect(page.locator("#slug-error")).toHaveText(
    "El identificador debe tener entre 3 y 40 caracteres, entre letras, números y guiones",
  );

  await crearTienda(page, "", "");
  await expect(page.locator("#nombre-error")).toHaveText("Escribe el nombre de la tienda");
  await expect(page.locator("#slug-error")).toHaveText("Escribe un identificador para la dirección de tu tienda");
  await expect(page).toHaveURL("/tienda/nueva");
});

test("C8 · el identificador «nueva» está reservado", async ({ page }) => {
  await registrar(page);
  await crearTienda(page, "Tienda Nueva", "Nueva");
  await expect(page.locator("#slug-error")).toHaveText("Ese identificador está reservado. Prueba con otro.");
  await expect(page).toHaveURL("/tienda/nueva");
});

test("C9 · sin sesión, el panel envía a iniciar sesión y después vuelve al panel", async ({ page }) => {
  await page.goto("/tienda/tienda-andina/panel");
  await expect(page).toHaveURL("/login?siguiente=%2Ftienda%2Ftienda-andina%2Fpanel");

  await page.getByLabel("Correo").fill("ana@ejemplo.test");
  await page.getByLabel("Contraseña").fill("demo2026x");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL("/tienda/tienda-andina/panel");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tienda Andina");
});

for (const ruta of ["/tienda/nueva", "/tienda/tienda-andina/panel"]) {
  test(`C9 · ${ruta} con una sesión que ya no vale envía a iniciar sesión`, async ({ page, context, baseURL }) => {
    // Es lo que pasa al reiniciar el servidor: la cookie sigue en el navegador, pero la sesión ya no existe.
    await context.addCookies([{ name: "tf_sesion_demo", value: "inventada", url: baseURL! }]);
    await page.goto(ruta);
    await expect(page).toHaveURL(`/login?siguiente=${encodeURIComponent(ruta)}`);
  });
}

test("C9 · sin sesión, /tienda/nueva envía a iniciar sesión y después vuelve al formulario", async ({ page, context }) => {
  const correo = await registrar(page);
  await context.clearCookies();

  await page.goto("/tienda/nueva");
  await expect(page).toHaveURL("/login?siguiente=%2Ftienda%2Fnueva");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill(contrasena);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await expect(page).toHaveURL("/tienda/nueva");
  await expect(page.getByRole("button", { name: "Crear tienda" })).toBeVisible();
});

test("C10 · quien no es miembro no entra al panel aunque tenga sesión", async ({ page }) => {
  await registrar(page);
  const respuesta = await page.goto("/tienda/tienda-andina/panel");
  expect(respuesta?.status()).toBe(404);
});

test("C11 · quien ya es dueña va a su panel en lugar de ver el formulario", async ({ page }) => {
  await entrarComoAna(page);
  await page.goto("/tienda/nueva");
  await expect(page).toHaveURL("/tienda/tienda-andina/panel");

  // Desde la página pública, la dueña sí ve el enlace al panel.
  await page.goto("/tienda/tienda-andina");
  await page.getByRole("link", { name: "Ir al panel" }).click();
  await expect(page).toHaveURL("/tienda/tienda-andina/panel");
});

test("C11 · si ya creó su tienda en otra pestaña, el formulario avisa y no crea una segunda", async ({ page, context }) => {
  await registrar(page);
  const primera = `primera-${unico()}`;
  const segunda = `segunda-${unico()}`;

  // La otra pestaña deja el formulario abierto y lleno antes de que exista la primera tienda.
  const otra = await context.newPage();
  await otra.goto("/tienda/nueva");
  await otra.getByLabel("Nombre de la tienda").fill("Segunda tienda");
  await otra.getByLabel("Identificador").fill(segunda);

  await crearTienda(page, "Primera tienda", primera);
  await expect(page).toHaveURL(`/tienda/${primera}/panel`);

  await otra.getByRole("button", { name: "Crear tienda" }).click();
  await expect(otra.getByText("Ya tienes una tienda", { exact: true })).toBeVisible();
  expect((await otra.goto(`/tienda/${segunda}`))?.status()).toBe(404);
});

test("C14 · con la sesión vencida, enviar el formulario lleva a iniciar sesión y no crea la tienda", async ({ page, context }) => {
  await registrar(page);
  const slug = `vencida-${unico()}`;
  await page.goto("/tienda/nueva");
  await page.getByLabel("Nombre de la tienda").fill("Tienda sin sesión");
  await page.getByLabel("Identificador").fill(slug);

  await context.clearCookies();
  await page.getByRole("button", { name: "Crear tienda" }).click();

  await expect(page).toHaveURL("/login?siguiente=%2Ftienda%2Fnueva");
  expect((await page.goto(`/tienda/${slug}`))?.status()).toBe(404);
});
