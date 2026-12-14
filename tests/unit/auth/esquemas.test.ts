import { describe, expect, it } from "vitest";
import { REGLA_CONTRASENA, esquemaInicioSesion, esquemaRegistro } from "@/lib/auth/esquemas";

const errorDe = (resultado: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }, campo: string) =>
  resultado.error?.issues.find((i) => i.path[0] === campo)?.message;

describe("esquemaRegistro", () => {
  it("acepta un correo válido y una contraseña que cumple la regla (C1)", () => {
    const r = esquemaRegistro.safeParse({ correo: "ana@ejemplo.test", contrasena: "obra2026x" });
    expect(r.success).toBe(true);
  });

  it("quita espacios y pasa el correo a minúsculas (regla 1)", () => {
    const r = esquemaRegistro.parse({ correo: "  Ana@Ejemplo.test ", contrasena: "obra2026x" });
    expect(r.correo).toBe("ana@ejemplo.test");
  });

  it.each(["juan@", "juan.com", "a b@c.com", "@dominio.com"])("rechaza el correo mal formado %s (C5)", (correo) => {
    const r = esquemaRegistro.safeParse({ correo, contrasena: "obra2026x" });
    expect(r.success).toBe(false);
    expect(errorDe(r, "correo")).toBe("Escribe un correo válido, por ejemplo nombre@dominio.com");
  });

  it.each([
    ["corta", "abc12"],
    ["sin número", "abcdefgh"],
    ["sin letra", "12345678"],
    ["de más de 72 caracteres", "a1".repeat(37)],
  ])("rechaza una contraseña %s (C6)", (_caso, contrasena) => {
    const r = esquemaRegistro.safeParse({ correo: "ana@ejemplo.test", contrasena });
    expect(r.success).toBe(false);
    expect(errorDe(r, "contrasena")).toBe(REGLA_CONTRASENA);
  });

  it("acepta los límites: 8 y 72 caracteres", () => {
    expect(esquemaRegistro.safeParse({ correo: "ana@ejemplo.test", contrasena: "abcdefg1" }).success).toBe(true);
    expect(esquemaRegistro.safeParse({ correo: "ana@ejemplo.test", contrasena: "a1".repeat(36) }).success).toBe(true);
  });

  it("cuenta la ñ y las tildes como letras", () => {
    expect(esquemaRegistro.safeParse({ correo: "ana@ejemplo.test", contrasena: "ññññññ12" }).success).toBe(true);
  });

  it("mide el máximo en bytes: 40 ñ y un número superan los 72 (C6)", () => {
    const r = esquemaRegistro.safeParse({ correo: "ana@ejemplo.test", contrasena: `${"ñ".repeat(40)}1` });
    expect(errorDe(r, "contrasena")).toBe(REGLA_CONTRASENA);
    expect(esquemaRegistro.safeParse({ correo: "ana@ejemplo.test", contrasena: `${"ñ".repeat(35)}12` }).success).toBe(true);
  });

  it("rechaza un correo de más de 254 caracteres (C5)", () => {
    const r = esquemaRegistro.safeParse({ correo: `${"a".repeat(250)}@b.co`, contrasena: "obra2026x" });
    expect(errorDe(r, "correo")).toBe("El correo es demasiado largo");
  });

  it("indica el campo vacío (C8)", () => {
    const r = esquemaRegistro.safeParse({ correo: "", contrasena: "" });
    expect(errorDe(r, "correo")).toBe("Escribe tu correo");
    expect(errorDe(r, "contrasena")).toBe("Escribe una contraseña");
  });

  it("trata un correo de solo espacios como vacío (C8)", () => {
    const r = esquemaRegistro.safeParse({ correo: "   ", contrasena: "obra2026x" });
    expect(errorDe(r, "correo")).toBe("Escribe tu correo");
  });
});

describe("esquemaInicioSesion", () => {
  it("no aplica la regla de formato a la contraseña: solo que no esté vacía", () => {
    expect(esquemaInicioSesion.safeParse({ correo: "ana@ejemplo.test", contrasena: "x" }).success).toBe(true);
  });

  it("indica el campo vacío (C8)", () => {
    const r = esquemaInicioSesion.safeParse({ correo: "", contrasena: "" });
    expect(errorDe(r, "correo")).toBe("Escribe tu correo");
    expect(errorDe(r, "contrasena")).toBe("Escribe tu contraseña");
  });
});
