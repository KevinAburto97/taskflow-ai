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
    ["la--cantera!", "la-cantera"],
    ["LA CANTERA", "la-cantera"],
    ["-tienda-", "tienda"],
    ["obra.2026", "obra-2026"],
    ["andamio   sur", "andamio-sur"],
    ["la-cantera", "la-cantera"],
    ["¡¡!!", ""],
  ])("convierte «%s» en «%s»", (escrito, esperado) => {
    expect(convertirSlug(escrito)).toBe(esperado);
  });
});

describe("esquemaTienda", () => {
  it("C1 · acepta un nombre y un identificador válidos", () => {
    const r = validar("Ferretería La Cantera", "la-cantera");
    expect(r.success && r.data).toEqual({ nombre: "Ferretería La Cantera", slug: "la-cantera" });
  });

  it("C2 · entrega el identificador ya convertido", () => {
    const r = validar("Mi tienda", "  Ferretería_Ñandú  ");
    expect(r.success && r.data.slug).toBe("ferreteria-nandu");
  });

  it("regla 3 · quita los espacios de los extremos del nombre", () => {
    const r = validar("  La Cantera  ", "la-cantera");
    expect(r.success && r.data.nombre).toBe("La Cantera");
  });

  it.each(["a", "x".repeat(81)])("C6 · rechaza el nombre «%s» por su largo", (nombre) => {
    expect(errorDe(validar(nombre, "la-cantera"), "nombre")).toBe(LARGO_NOMBRE);
  });

  it.each(["ab", "x".repeat(80)])("C6 · acepta un nombre en el límite", (nombre) => {
    expect(validar(nombre, "la-cantera").success).toBe(true);
  });

  it("C6 · el largo del nombre se mide sin los espacios de los extremos", () => {
    expect(errorDe(validar("  a  ", "la-cantera"), "nombre")).toBe(LARGO_NOMBRE);
    expect(validar(`  ${"x".repeat(80)}  `, "la-cantera").success).toBe(true);
  });

  it("C6 · el largo del identificador se mide ya convertido", () => {
    // 42 caracteres escritos que quedan en 40.
    expect(validar("La Cantera", `${"x".repeat(40)}!!`).success).toBe(true);
    // 40 letras escritas que quedan en 41 por el guion que reemplaza al espacio.
    expect(errorDe(validar("La Cantera", `${"x".repeat(20)} ${"x".repeat(20)}`), "slug")).toBe(LARGO_SLUG);
  });

  it.each(["ab", "a!", "¡¡!!", "x".repeat(41)])("C6 · rechaza el identificador «%s» por su largo ya convertido", (slug) => {
    expect(errorDe(validar("La Cantera", slug), "slug")).toBe(LARGO_SLUG);
  });

  it.each(["abc", "x".repeat(40)])("C6 · acepta un identificador en el límite", (slug) => {
    expect(validar("La Cantera", slug).success).toBe(true);
  });

  it.each([
    ["", "la-cantera", "nombre", "Escribe el nombre de la tienda"],
    ["   ", "la-cantera", "nombre", "Escribe el nombre de la tienda"],
    [null, "la-cantera", "nombre", "Escribe el nombre de la tienda"],
    ["La Cantera", "", "slug", "Escribe un identificador para la dirección de tu tienda"],
    ["La Cantera", "   ", "slug", "Escribe un identificador para la dirección de tu tienda"],
    ["La Cantera", undefined, "slug", "Escribe un identificador para la dirección de tu tienda"],
  ] as const)("C7 · campo vacío (%j, %j) da el error en %s", (nombre, slug, campo, mensaje) => {
    expect(errorDe(validar(nombre, slug), campo)).toBe(mensaje);
  });

  it.each(["nueva", "Nueva", " NUEVA "])("C8 · «%s» está reservado", (slug) => {
    expect(errorDe(validar("La Cantera", slug), "slug")).toBe("Ese identificador está reservado. Prueba con otro.");
  });
});
