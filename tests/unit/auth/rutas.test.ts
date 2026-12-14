import { describe, expect, it } from "vitest";
import { destinoSeguro, esRutaProtegida, rutaDeLogin } from "@/lib/auth/rutas";

describe("esRutaProtegida (C9)", () => {
  it.each(["/cuenta", "/cuenta/", "/cuenta/datos", "/tienda/nueva"])("protege %s", (ruta) => {
    expect(esRutaProtegida(ruta)).toBe(true);
  });

  it.each(["/", "/login", "/registro", "/api/salud", "/cuentas", "/tienda/nuevacosa", "/tienda/demo"])("no protege %s", (ruta) => {
    expect(esRutaProtegida(ruta)).toBe(false);
  });
});

// Spec H-02 · regla 14: la zona de panel de una tienda es privada; su página pública, no.
describe("esRutaProtegida · zona de panel de una tienda (H-02, C9)", () => {
  it.each(["/tienda/el-maestro/panel", "/tienda/el-maestro/panel/", "/tienda/el-maestro/panel/productos", "/tienda/tienda-andina/panel"])(
    "protege %s",
    (ruta) => {
      expect(esRutaProtegida(ruta)).toBe(true);
    },
  );

  it.each(["/tienda/el-maestro", "/tienda/el-maestro/", "/tienda/el-maestro/panelista", "/tienda/el-maestro/catalogo", "/tienda", "/panel"])(
    "no protege %s",
    (ruta) => {
      expect(esRutaProtegida(ruta)).toBe(false);
    },
  );
});

describe("rutaDeLogin (C9)", () => {
  it("lleva la ruta de origen en el parámetro siguiente", () => {
    expect(rutaDeLogin("/cuenta")).toBe("/login?siguiente=%2Fcuenta");
  });
});

describe("destinoSeguro (C10)", () => {
  it.each(["/cuenta", "/tienda/nueva", "/cuenta?pestana=datos"])("acepta la ruta interna %s", (ruta) => {
    expect(destinoSeguro(ruta)).toBe(ruta);
  });

  it.each([
    "https://otro-sitio.test",
    "//otro-sitio.test",
    "/\\otro-sitio.test",
    "/ruta\\otro",
    "otro-sitio.test",
    "javascript:alert(1)",
    "/ruta\nmaliciosa",
    "",
    null,
    undefined,
  ])("ignora %j y devuelve /", (valor) => {
    expect(destinoSeguro(valor)).toBe("/");
  });
});
