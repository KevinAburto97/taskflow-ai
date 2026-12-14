import { describe, expect, it } from "vitest";
import { ROLES_ASIGNABLES, esquemaAgregarMiembro, esquemaCambiarRol, gestionaEquipo } from "@/lib/tiendas/equipo";

// Spec H-03 · reglas 1, 6 y 16, y criterio C11.
const errorDe = (resultado: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }, campo: string) =>
  resultado.success ? undefined : resultado.error?.issues.find((i) => i.path[0] === campo)?.message;

describe("gestionaEquipo (reglas 1 y 16)", () => {
  it.each([
    ["duena", true],
    ["admin", true],
    ["vendedor", false],
    ["cliente", false],
  ] as const)("el rol %s gestiona el equipo: %s", (rol, esperado) => {
    expect(gestionaEquipo(rol)).toBe(esperado);
  });
});

describe("roles asignables (regla 6)", () => {
  it("son admin, vendedor y cliente; duena no se asigna", () => {
    expect([...ROLES_ASIGNABLES]).toEqual(["admin", "vendedor", "cliente"]);
  });
});

describe("esquemaAgregarMiembro", () => {
  it("acepta un correo y un rol válidos, y normaliza el correo (regla 5)", () => {
    const r = esquemaAgregarMiembro.safeParse({ correo: "  Beto@Ejemplo.test ", rol: "vendedor" });
    expect(r.success && r.data).toEqual({ correo: "beto@ejemplo.test", rol: "vendedor" });
  });

  it.each(["admin", "vendedor", "cliente"])("acepta el rol %s", (rol) => {
    expect(esquemaAgregarMiembro.safeParse({ correo: "beto@ejemplo.test", rol }).success).toBe(true);
  });

  it.each([
    ["", "Escribe tu correo"],
    ["   ", "Escribe tu correo"],
    [null, "Escribe tu correo"],
    ["beto@", "Escribe un correo válido, por ejemplo nombre@dominio.com"],
    ["beto.com", "Escribe un correo válido, por ejemplo nombre@dominio.com"],
  ])("C11 · correo %j da «%s»", (correo, mensaje) => {
    expect(errorDe(esquemaAgregarMiembro.safeParse({ correo, rol: "vendedor" }), "correo")).toBe(mensaje);
  });

  it.each(["duena", "jefe", "", "ADMIN", null, undefined])("C11 · el rol %j no es válido", (rol) => {
    expect(errorDe(esquemaAgregarMiembro.safeParse({ correo: "beto@ejemplo.test", rol }), "rol")).toBe("Elige un rol válido");
  });
});

describe("esquemaCambiarRol", () => {
  it("acepta un identificador de persona y un rol asignable", () => {
    const r = esquemaCambiarRol.safeParse({ usuarioId: "u1", rol: "admin" });
    expect(r.success && r.data).toEqual({ usuarioId: "u1", rol: "admin" });
  });

  it("C11 · rechaza el rol duena", () => {
    expect(errorDe(esquemaCambiarRol.safeParse({ usuarioId: "u1", rol: "duena" }), "rol")).toBe("Elige un rol válido");
  });

  it.each(["", null, undefined])("rechaza un identificador de persona vacío (%j)", (usuarioId) => {
    expect(esquemaCambiarRol.safeParse({ usuarioId, rol: "admin" }).success).toBe(false);
  });
});
