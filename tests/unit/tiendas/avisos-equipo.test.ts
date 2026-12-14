import { describe, expect, it } from "vitest";
import { claveDeAviso, mensajeDeAviso } from "@/lib/tiendas/avisos-equipo";

// Spec H-03 · qué aviso ve la persona después de cambiar un rol o quitar a alguien (C10, C13 y C14).
// La dirección lleva una clave (`?aviso=duena`) y la pantalla la convierte en el texto.
const FALLO = "No pudimos completar la operación. Inténtalo de nuevo.";

describe("avisos del equipo", () => {
  it.each([
    ["C10", "La dueña de la tienda no se puede quitar ni cambiar de rol", "duena"],
    ["C14", "Esa persona no es miembro de la tienda", "miembro"],
    ["C11", "Elige un rol válido", "rol"],
    ["C13", FALLO, "fallo"],
  ])("%s · «%s» viaja como «%s» y la pantalla muestra el mismo texto", (_criterio, mensaje, clave) => {
    expect(claveDeAviso(mensaje)).toBe(clave);
    expect(mensajeDeAviso(clave)).toBe(mensaje);
  });

  it("C13 · un mensaje desconocido o ausente se muestra como fallo, sin detalle técnico", () => {
    expect(claveDeAviso("connection refused 10.0.0.5:5432")).toBe("fallo");
    expect(claveDeAviso(undefined)).toBe("fallo");
  });

  it.each([undefined, "", "otra", "constructor", "toString", ["duena"], "<b>hola</b>"])(
    "una clave que no existe (%j) no muestra nada: nadie escribe el aviso desde la dirección",
    (clave) => {
      expect(mensajeDeAviso(clave)).toBeUndefined();
    },
  );
});
