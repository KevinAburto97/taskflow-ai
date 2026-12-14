import { expect, test } from "@playwright/test";

test("la página de inicio carga y tiene un único h1", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("TaskFlow AI");
  await expect(page.locator("h1")).toHaveCount(1);
});

test("la verificación de vida responde ok", async ({ request }) => {
  const respuesta = await request.get("/api/salud");
  expect(respuesta.ok()).toBeTruthy();
  expect(await respuesta.json()).toMatchObject({ estado: "ok" });
});
