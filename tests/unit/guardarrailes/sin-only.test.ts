import { describe, expect, it } from "vitest";
import {
  esArchivoDePrueba,
  formatearViolacion,
  lineasAgregadas,
  lineasConOnly,
  violacionesDeOnly,
} from "@/lib/guardarrailes/sin-only";

// Regla de CLAUDE.md: «no dejar pruebas con .only». Una prueba marcada así hace que el resto
// del archivo no corra, y el CI queda en verde sin haber probado nada.
// Los ejemplos van como texto: este archivo no debe disparar su propia regla.

describe("lineasConOnly", () => {
  it("viola la regla: una prueba marcada con .only", () => {
    const contenido = ['it("suma", () => {});', 'it.only("resta", () => {});', 'it("multiplica", () => {});'].join("\n");
    expect(lineasConOnly(contenido)).toEqual([2]);
  });

  it("no viola la regla: pruebas normales", () => {
    const contenido = ['describe("carrito", () => {', '  it("agrega un producto", () => {});', "});"].join("\n");
    expect(lineasConOnly(contenido)).toEqual([]);
  });

  it("no viola la regla: la palabra solo aparece en un comentario", () => {
    const contenido = [
      "// recuerda quitar el it.only antes de subir",
      "/* describe.only(\"viejo\", () => {}) */",
      "/**",
      " * test.only se usa para depurar",
      " */",
      'it("suma", () => {}); // antes era it.only',
    ].join("\n");
    expect(lineasConOnly(contenido)).toEqual([]);
  });

  it("no viola la regla: aparece dentro de un texto", () => {
    const contenido = ['const ejemplo = "it.only(1)";', "const otro = 'describe.only';", "const plantilla = `test.only`;"].join("\n");
    expect(lineasConOnly(contenido)).toEqual([]);
  });

  it.each([
    ["describe.only", 'describe.only("carrito", () => {});'],
    ["test.only", 'test.only("carrito", () => {});'],
    ["it.only.each", 'it.only.each([1, 2])("caso %s", () => {});'],
    ["it.concurrent.only", 'it.concurrent.only("caso", () => {});'],
    ["test.describe.only (Playwright)", 'test.describe.only("flujo", () => {});'],
    ["con espacios y salto de línea", "it\n  .only('caso', () => {});"],
  ])("detecta %s", (_nombre, contenido) => {
    expect(lineasConOnly(contenido)).toHaveLength(1);
  });

  it("detecta la marca después de un comentario de bloque que ya cerró", () => {
    const contenido = ["/* nota */ it.only('caso', () => {});"].join("\n");
    expect(lineasConOnly(contenido)).toEqual([1]);
  });

  it("no confunde otros usos de la palabra", () => {
    const contenido = ["const soloLectura = opciones.only;", "lista.only();", "const itonly = 1;", "submit.only('x');"].join("\n");
    expect(lineasConOnly(contenido)).toEqual([]);
  });

  it("un texto con comillas escapadas no rompe el análisis", () => {
    const contenido = ['const t = "dice \\"hola\\" // no es comentario";', "it.only('caso', () => {});"].join("\n");
    expect(lineasConOnly(contenido)).toEqual([2]);
  });
});

describe("esArchivoDePrueba", () => {
  it.each(["tests/unit/carrito.test.ts", "e2e/carrito.spec.ts", "tests/unit/boton.test.tsx", "tests/x.test.mts"])(
    "%s es un archivo de prueba",
    (ruta) => {
      expect(esArchivoDePrueba(ruta)).toBe(true);
    },
  );

  it.each(["lib/carrito/calculo.ts", "docs/pruebas.md", "tests/soporte/vacio.ts", "lib/test.ts"])("%s no lo es", (ruta) => {
    expect(esArchivoDePrueba(ruta)).toBe(false);
  });
});

const DIFF = [
  "diff --git a/tests/unit/carrito.test.ts b/tests/unit/carrito.test.ts",
  "index 1111111..2222222 100644",
  "--- a/tests/unit/carrito.test.ts",
  "+++ b/tests/unit/carrito.test.ts",
  "@@ -2 +2 @@",
  '-it("resta", () => {});',
  '+it.only("resta", () => {});',
  "@@ -9,0 +10,2 @@",
  "+// nota",
  '+it("divide", () => {});',
  "diff --git a/lib/carrito/calculo.ts b/lib/carrito/calculo.ts",
  "--- a/lib/carrito/calculo.ts",
  "+++ b/lib/carrito/calculo.ts",
  "@@ -1 +1 @@",
  "-export const a = 1;",
  "+export const a = 2;",
  "diff --git a/tests/unit/viejo.test.ts b/tests/unit/viejo.test.ts",
  "--- a/tests/unit/viejo.test.ts",
  "+++ /dev/null",
  "@@ -1 +0,0 @@",
  '-it.only("viejo", () => {});',
].join("\n");

describe("lineasAgregadas", () => {
  it("devuelve, por archivo, los números de las líneas nuevas", () => {
    const agregadas = lineasAgregadas(DIFF);
    expect([...agregadas.keys()]).toEqual(["tests/unit/carrito.test.ts", "lib/carrito/calculo.ts"]);
    expect([...agregadas.get("tests/unit/carrito.test.ts")!]).toEqual([2, 10, 11]);
    expect([...agregadas.get("lib/carrito/calculo.ts")!]).toEqual([1]);
  });

  it("un diff vacío no tiene líneas", () => {
    expect(lineasAgregadas("").size).toBe(0);
  });

  it("cuenta bien con líneas de contexto", () => {
    const diff = ["+++ b/e2e/a.spec.ts", "@@ -1,3 +1,4 @@", " uno", "+dos", " tres", " cuatro"].join("\n");
    expect([...lineasAgregadas(diff).get("e2e/a.spec.ts")!]).toEqual([2]);
  });
});

describe("violacionesDeOnly", () => {
  const archivos: Record<string, string> = {
    "tests/unit/carrito.test.ts": ['it("suma", () => {});', 'it.only("resta", () => {});'].join("\n"),
    "lib/carrito/calculo.ts": "export const a = 2; // it.only",
  };
  const leer = (ruta: string) => archivos[ruta] ?? null;

  it("reporta la marca agregada en un archivo de prueba, con archivo y línea", () => {
    expect(violacionesDeOnly(DIFF, leer)).toEqual([{ archivo: "tests/unit/carrito.test.ts", linea: 2 }]);
  });

  it("no reporta una marca que ya estaba y no forma parte del diff", () => {
    const diff = ["+++ b/tests/unit/carrito.test.ts", "@@ -1 +1 @@", '-it("sum", () => {});', '+it("suma", () => {});'].join("\n");
    expect(violacionesDeOnly(diff, leer)).toEqual([]);
  });

  it("ignora los archivos que no son de prueba y los que no se pueden leer", () => {
    const diff = [
      "+++ b/lib/carrito/calculo.ts",
      "@@ -1 +1 @@",
      "+it.only('x')",
      "+++ b/tests/unit/borrado.test.ts",
      "@@ -0,0 +1 @@",
      "+it.only('x')",
    ].join("\n");
    expect(violacionesDeOnly(diff, () => null)).toEqual([]);
  });

  it("sin cambios no hay violaciones", () => {
    expect(violacionesDeOnly("", leer)).toEqual([]);
  });
});

describe("formatearViolacion", () => {
  it("usa el formato de anotación de GitHub Actions", () => {
    expect(formatearViolacion({ archivo: "tests/unit/carrito.test.ts", linea: 2 })).toBe(
      "::error file=tests/unit/carrito.test.ts,line=2::Quita el .only: con él, el resto de las pruebas del archivo no corre.",
    );
  });

  it("escapa los caracteres con los que un nombre de archivo podría inyectar otra orden", () => {
    const salida = formatearViolacion({ archivo: "tests/a,b:c%d\n::warning::x.test.ts", linea: 1 });
    expect(salida.split("\n")).toHaveLength(1);
    expect(salida.startsWith("::error file=tests/a%2Cb%3Ac%25d%0A%3A%3Awarning%3A%3Ax.test.ts,line=1::")).toBe(true);
  });
});
