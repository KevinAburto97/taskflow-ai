import { expect, test, type Browser, type Page } from "@playwright/test";

// Spec H-03 · Agregar miembros y asignar roles. Corre en modo demostración (datos en memoria).
// El servidor conserva los datos entre corridas: cada prueba registra sus cuentas y crea su tienda.
// No se modifica «Andamio Sur», que usan las pruebas de H-02.
test.skip(Boolean(process.env.E2E_SUPABASE), "H-03 todavía no trabaja con Supabase (limitación temporal de la spec)");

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

/** Registra a la dueña, crea su tienda y la deja en la pantalla del equipo. */
async function duenaConTienda(page: Page) {
  const correo = await registrar(page);
  // El identificador no lleva la palabra «equipo»: el panel enlaza la dirección de la tienda y se confundiría con el enlace «Equipo».
  const slug = `tda-${unico()}`;
  await page.goto("/tienda/nueva");
  await page.getByLabel("Nombre de la tienda").fill("Tienda de equipo");
  await page.getByLabel("Identificador").fill(slug);
  await page.getByRole("button", { name: "Crear tienda" }).click();
  await expect(page).toHaveURL(`/tienda/${slug}/panel`);
  await page.getByRole("link", { name: "Equipo", exact: true }).click();
  await expect(page).toHaveURL(`/tienda/${slug}/panel/equipo`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Equipo");
  return { correo, slug };
}

/** Otra persona, en su propio navegador, con cuenta y sesión iniciada. */
async function otraPersona(browser: Browser) {
  const contexto = await browser.newContext();
  const page = await contexto.newPage();
  const correo = await registrar(page);
  return { page, correo, cerrar: () => contexto.close() };
}

async function agregar(page: Page, correo: string, rol: "admin" | "vendedor" | "cliente") {
  await page.getByLabel("Correo", { exact: true }).fill(correo);
  await page.getByLabel("Rol", { exact: true }).selectOption(rol);
  await page.getByRole("button", { name: "Agregar" }).click();
}

// Las filas se buscan dentro de la lista del equipo, no en toda la página.
const filas = (page: Page) => page.getByRole("list", { name: "Miembros del equipo" }).getByRole("listitem");
const fila = (page: Page, correo: string) => filas(page).filter({ hasText: correo });
// El rol de un miembro es el valor de su selector: el texto de la fila incluye todas las opciones y no sirve para afirmar.
const rolDe = (page: Page, correo: string) => page.getByLabel(`Rol de ${correo}`, { exact: true });

/**
 * Comprueba el rol guardado, no el que quedó elegido en el selector: vuelve a pedir la pantalla
 * (con una navegación nueva, que no restaura los formularios) hasta ver el rol esperado.
 */
async function esperarRolGuardado(page: Page, slug: string, correo: string, rol: string) {
  await expect(async () => {
    await page.goto(`/tienda/${slug}/panel/equipo`);
    await expect(rolDe(page, correo)).toHaveValue(rol, { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
}

test("C1, C3 y C4 · la dueña agrega a una persona, le cambia el rol y la quita", async ({ page, browser }) => {
  const miembro = await otraPersona(browser);
  const { slug } = await duenaConTienda(page);

  // C1 · agregar como vendedor
  await agregar(page, miembro.correo, "vendedor");
  await expect(rolDe(page, miembro.correo)).toHaveValue("vendedor");
  await miembro.page.goto(`/tienda/${slug}/panel`);
  await expect(miembro.page.getByText("Tu rol: Ventas")).toBeVisible();
  // C6 · un vendedor no ve el enlace ni la pantalla del equipo
  await expect(miembro.page.getByRole("link", { name: "Equipo", exact: true })).toHaveCount(0);
  expect((await miembro.page.goto(`/tienda/${slug}/panel/equipo`))?.status()).toBe(404);

  // C3 · cambiar el rol a admin
  await rolDe(page, miembro.correo).selectOption("admin");
  await page.getByRole("button", { name: `Cambiar el rol de ${miembro.correo}` }).click();
  await esperarRolGuardado(page, slug, miembro.correo, "admin");
  // Regla 3 · como admin ya ve el enlace «Equipo» en el panel, y lo lleva a la pantalla.
  await miembro.page.goto(`/tienda/${slug}/panel`);
  // En desarrollo, un clic hecho antes de que la página termine de activarse se puede perder: se reintenta.
  await expect(async () => {
    await miembro.page.getByRole("link", { name: "Equipo", exact: true }).click();
    await expect(miembro.page).toHaveURL(`/tienda/${slug}/panel/equipo`, { timeout: 3000 });
  }).toPass({ timeout: 20_000 });
  await expect(miembro.page.getByRole("heading", { level: 1 })).toHaveText("Equipo");

  // C4 · quitar
  await page.getByRole("button", { name: `Quitar a ${miembro.correo}` }).click();
  await expect(fila(page, miembro.correo)).toHaveCount(0);
  expect((await miembro.page.goto(`/tienda/${slug}/panel`))?.status()).toBe(404);
  // Su cuenta sigue existiendo.
  await miembro.page.goto("/cuenta");
  await expect(miembro.page.getByText(miembro.correo)).toBeVisible();

  await miembro.cerrar();
});

test("C5 · la lista muestra a la dueña primero y sin controles en su fila", async ({ page, browser }) => {
  const miembro = await otraPersona(browser);
  const { correo } = await duenaConTienda(page);
  await agregar(page, miembro.correo, "cliente");
  await expect(rolDe(page, miembro.correo)).toHaveValue("cliente");

  const lista = filas(page);
  await expect(lista).toHaveCount(2);
  await expect(lista.first()).toContainText(correo);
  await expect(lista.first()).toContainText("Dueña");
  await expect(lista.first().getByRole("button")).toHaveCount(0);
  await expect(lista.first().getByRole("combobox")).toHaveCount(0);
  await expect(lista.nth(1).getByRole("button", { name: `Quitar a ${miembro.correo}` })).toBeVisible();

  await miembro.cerrar();
});

test("C7 · la dueña de una tienda no ve el equipo de otra", async ({ page }) => {
  await duenaConTienda(page);
  expect((await page.goto("/tienda/andamio-sur/panel/equipo"))?.status()).toBe(404);
  expect((await page.goto(`/tienda/no-existe-${unico()}/panel/equipo`))?.status()).toBe(404);
});

test("C8 · un correo sin cuenta muestra el error en su campo y no agrega a nadie", async ({ page }) => {
  await duenaConTienda(page);
  const sinCuenta = `nadie-${unico()}@ejemplo.test`;
  await agregar(page, sinCuenta, "cliente");

  await expect(page.locator("#correo-error")).toHaveText("Esa persona no está registrada. Pídele que cree su cuenta primero.");
  await expect(page.getByLabel("Correo", { exact: true })).toHaveValue(sinCuenta);
  // «cliente» no es el rol que viene elegido por defecto: si vuelve, es porque el formulario lo conservó.
  await expect(page.getByLabel("Rol", { exact: true })).toHaveValue("cliente");
  await expect(filas(page)).toHaveCount(1);
});

test("C9 · quien ya es miembro no se agrega otra vez, tampoco la dueña a sí misma", async ({ page, browser }) => {
  const miembro = await otraPersona(browser);
  const { correo } = await duenaConTienda(page);
  await agregar(page, miembro.correo, "vendedor");
  await expect(rolDe(page, miembro.correo)).toHaveValue("vendedor");

  await agregar(page, miembro.correo, "admin");
  await expect(page.locator("#correo-error")).toHaveText("Esa persona ya es miembro de la tienda.");
  await expect(filas(page)).toHaveCount(2);
  await expect(rolDe(page, miembro.correo)).toHaveValue("vendedor");

  await agregar(page, correo, "cliente");
  await expect(page.locator("#correo-error")).toHaveText("Esa persona ya es miembro de la tienda.");
  await expect(fila(page, correo)).toContainText("Dueña");

  await miembro.cerrar();
});

test("C11 · el correo vacío o mal formado muestra el error en su campo", async ({ page }) => {
  await duenaConTienda(page);
  await agregar(page, "", "vendedor");
  await expect(page.locator("#correo-error")).toHaveText("Escribe tu correo");
  await agregar(page, "beto@", "vendedor");
  await expect(page.locator("#correo-error")).toHaveText("Escribe un correo válido, por ejemplo nombre@dominio.com");
  await expect(filas(page)).toHaveCount(1);
});

test("C12 · sin sesión, o con una sesión que ya no vale, la pantalla del equipo envía a iniciar sesión", async ({ page, context, baseURL }) => {
  await page.goto("/tienda/andamio-sur/panel/equipo");
  await expect(page).toHaveURL("/login?siguiente=%2Ftienda%2Fandamio-sur%2Fpanel%2Fequipo");

  // Una cookie inventada pasa el proxy: la página tiene que comprobar la sesión por su cuenta.
  await context.addCookies([{ name: "tf_sesion_demo", value: "inventada", url: baseURL! }]);
  await page.goto("/tienda/andamio-sur/panel/equipo");
  await expect(page).toHaveURL("/login?siguiente=%2Ftienda%2Fandamio-sur%2Fpanel%2Fequipo");
});

test("C12 · con la sesión vencida, enviar el formulario lleva a iniciar sesión y no agrega a nadie", async ({ page, browser, context }) => {
  const miembro = await otraPersona(browser);
  const { slug } = await duenaConTienda(page);
  await context.clearCookies();
  await agregar(page, miembro.correo, "admin");
  await expect(page).toHaveURL(`/login?siguiente=${encodeURIComponent(`/tienda/${slug}/panel/equipo`)}`);
  // No se agregó: la otra persona no entra al panel.
  expect((await miembro.page.goto(`/tienda/${slug}/panel`))?.status()).toBe(404);

  await miembro.cerrar();
});

test("C15 · quien es vendedor de una tienda puede crear la suya", async ({ page, browser }) => {
  const miembro = await otraPersona(browser);
  await duenaConTienda(page);
  await agregar(page, miembro.correo, "vendedor");
  await expect(rolDe(page, miembro.correo)).toHaveValue("vendedor");

  await miembro.page.goto("/tienda/nueva");
  await expect(miembro.page).toHaveURL("/tienda/nueva");
  await expect(miembro.page.getByRole("button", { name: "Crear tienda" })).toBeVisible();

  await miembro.cerrar();
});

test("C6 · quien pierde el permiso con la pantalla abierta no agrega, no cambia roles ni quita", async ({ page, browser }) => {
  const admin = await otraPersona(browser);
  const { slug } = await duenaConTienda(page);
  await agregar(page, admin.correo, "admin");
  await expect(rolDe(page, admin.correo)).toHaveValue("admin");

  // La persona administradora deja abierta la pantalla del equipo, con el enlace «Equipo» a la vista en el panel.
  await admin.page.goto(`/tienda/${slug}/panel/equipo`);
  await expect(admin.page.getByRole("heading", { level: 1 })).toHaveText("Equipo");

  // Mientras tanto, la dueña la pasa a ventas.
  await rolDe(page, admin.correo).selectOption("vendedor");
  await page.getByRole("button", { name: `Cambiar el rol de ${admin.correo}` }).click();
  await esperarRolGuardado(page, slug, admin.correo, "vendedor");

  // Agregar: el formulario responde con el mensaje.
  await agregar(admin.page, `nadie-${unico()}@ejemplo.test`, "cliente");
  await expect(admin.page.getByText("No tienes permiso para gestionar el equipo de esta tienda")).toBeVisible();

  // Quitar: «no encontrada», lo mismo que al abrir la pantalla.
  await admin.page.getByRole("button", { name: `Quitar a ${admin.correo}` }).click();
  await expect(admin.page.getByRole("heading", { name: /could not be found/i })).toBeVisible();

  // Nada cambió: siguen la dueña y esa persona, con el rol de ventas.
  await esperarRolGuardado(page, slug, admin.correo, "vendedor");
  await expect(filas(page)).toHaveCount(2);

  await admin.cerrar();
});

test("C14 · quitar a quien ya no es miembro muestra el aviso y no cambia nada", async ({ page, browser, context }) => {
  const miembro = await otraPersona(browser);
  const { slug } = await duenaConTienda(page);
  await agregar(page, miembro.correo, "vendedor");
  await expect(rolDe(page, miembro.correo)).toHaveValue("vendedor");

  // Otra pestaña de la dueña se queda con la lista vieja.
  const otra = await context.newPage();
  await otra.goto(`/tienda/${slug}/panel/equipo`);
  await expect(fila(otra, miembro.correo)).toHaveCount(1);

  await page.getByRole("button", { name: `Quitar a ${miembro.correo}` }).click();
  await expect(fila(page, miembro.correo)).toHaveCount(0);

  await otra.getByRole("button", { name: `Quitar a ${miembro.correo}` }).click();
  await expect(otra.getByText("Esa persona no es miembro de la tienda")).toBeVisible();
  await expect(filas(otra)).toHaveCount(1);

  await miembro.cerrar();
});
