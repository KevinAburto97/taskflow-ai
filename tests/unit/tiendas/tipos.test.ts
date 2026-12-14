import { describe, expect, it } from "vitest";
import { ROLES_DE_PANEL, entraAlPanel } from "@/lib/tiendas/tipos";

// Spec H-02 · regla 11 y C10: al panel entran la dueña, administración y ventas; un cliente, no.
describe("entraAlPanel", () => {
  it.each([
    ["duena", true],
    ["admin", true],
    ["vendedor", true],
    ["cliente", false],
  ] as const)("C10 · el rol %s entra al panel: %s", (rol, esperado) => {
    expect(entraAlPanel(rol)).toBe(esperado);
  });

  it("C10 · la lista de roles con panel es exactamente dueña, administración y ventas", () => {
    expect([...ROLES_DE_PANEL].sort()).toEqual(["admin", "duena", "vendedor"]);
  });
});
