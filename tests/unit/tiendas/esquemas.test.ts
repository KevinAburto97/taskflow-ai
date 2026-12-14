import { describe, expect, it } from "vitest";
import { convertirSlug, esquemaTienda } from "@/lib/tiendas/esquemas";

// Spec H-02 · reglas 3 a 6.
const validar = (nombre: unknown, slug: unknown) => esquemaTienda.safeParse({ nombre, slug });
const errorDe = (resultado: ReturnType<typeof validar>, campo: "nombre" | "slug") =>
  resultado.success ? undefined : resultado.error.issues.find((i) => i.path[0] === campo)?.message;

const LARGO_NOMBRE = "El nombre debe tener entre 2 y 80 caracteres";
const LARGO_SLUG = "El identificador debe tener entre 3 y 40 caracteres, entre letras, números y guiones";

describe("convertirSlug (C2, regla 4)", () => {
  it.each([
    ["Mi Tienda", "mi-tienda"],
    ["  Ferretería_Ñandú  ", "ferreteria-nandu"],
    ["el--maestro!", "el-maestro"],
    ["EL MAESTRO", "el-maestro"],
    ["-tienda-", "tienda"],
    ["obra.2026", "obra-2026"],
    ["tienda   andina", "tienda-andina"],
    ["el-maestro", "el-maestro"],
    ["¡¡!!", ""],
  ])("convierte «%s» en «%s»", (escrito, esperado) => {
    expect(convertirSlug(escrito)).toBe(esperado);
  });
});

describe("esquemaTienda", () => {
  it("C1 · acepta un nombre y un identificador válidos", () => {
    const r = validar("Ferretería El Maestro", "el-maestro");
    expect(r.success && r.data).toEqual({ nombre: "Ferretería El Maestro", slug: "el-maestro" });
  });

  it("C2 · entrega el identificador ya convertido", () => {
    const r = validar("Mi tienda", "  Ferretería_Ñandú  ");
    expect(r.success && r.data.slug).toBe("ferreteria-nandu");
  });

  it("regla 3 · quita los espacios de los extremos del nombre", () => {
    const r = validar("  El Maestro  ", "el-maestro");
    expect(r.success && r.data.nombre).toBe("El Maestro");
  });

  it.each(["a", "x".repeat(81)])("C6 · rechaza el nombre «%s» por su largo", (nombre) => {
    expect(errorDe(validar(nombre, "el-maestro"), "nombre")).toBe(LARGO_NOMBRE);
  });

  it.each(["ab", "x".repeat(80)])("C6 · acepta un nombre en el límite", (nombre) => {
    expect(validar(nombre, "el-maestro").success).toBe(true);
  });

  it("C6 · el largo del nombre se mide sin los espacios de los extremos", () => {
    expect(errorDe(validar("  a  ", "el-maestro"), "nombre")).toBe(LARGO_NOMBRE);
    expect(validar(`  ${"x".repeat(80)}  `, "el-maestro").success).toBe(true);
  });

  it("C6 · el largo del identificador se mide ya convertido", () => {
    // 42 caracteres escritos que quedan en 40.
    expect(validar("El Maestro", `${"x".repeat(40)}!!`).success).toBe(true);
    // 40 letras escritas que quedan en 41 por el guion que reemplaza al espacio.
    expect(errorDe(validar("El Maestro", `${"x".repeat(20)} ${"x".repeat(20)}`), "slug")).toBe(LARGO_SLUG);
  });

  it.each(["ab", "a!", "¡¡!!", "x".repeat(41)])("C6 · rechaza el identificador «%s» por su largo ya convertido", (slug) => {
    expect(errorDe(validar("El Maestro", slug), "slug")).toBe(LARGO_SLUG);
  });

  it.each(["abc", "x".repeat(40)])("C6 · acepta un identificador en el límite", (slug) => {
    expect(validar("El Maestro", slug).success).toBe(true);
  });

  it.each([
    ["", "el-maestro", "nombre", "Escribe el nombre de la tienda"],
    ["   ", "el-maestro", "nombre", "Escribe el nombre de la tienda"],
    [null, "el-maestro", "nombre", "Escribe el nombre de la tienda"],
    ["El Maestro", "", "slug", "Escribe un identificador para la dirección de tu tienda"],
    ["El Maestro", "   ", "slug", "Escribe un identificador para la dirección de tu tienda"],
    ["El Maestro", undefined, "slug", "Escribe un identificador para la dirección de tu tienda"],
  ] as const)("C7 · campo vacío (%j, %j) da el error en %s", (nombre, slug, campo, mensaje) => {
    expect(errorDe(validar(nombre, slug), campo)).toBe(mensaje);
  });

  it.each(["nueva", "Nueva", " NUEVA "])("C8 · «%s» está reservado", (slug) => {
    expect(errorDe(validar("El Maestro", slug), "slug")).toBe("Ese identificador está reservado. Prueba con otro.");
  });
});
