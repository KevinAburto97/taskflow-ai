// Guardarraíl «no dejar pruebas con .only».
// Funciones puras: reciben texto y devuelven datos. No leen archivos ni ejecutan git;
// eso lo hace scripts/guardarrailes.mts. Este archivo no importa nada, para que Node
// lo pueda ejecutar directamente sin instalar dependencias.

export type Violacion = { archivo: string; linea: number };

const ARCHIVO_DE_PRUEBA = /\.(test|spec)\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;

// it.only, test.only, describe.only y sus cadenas (it.concurrent.only, test.describe.only…).
// El grupo 1 es la palabra «only», para saber en qué línea está.
const MARCA = /(?<![\w$.])(?:it|test|describe|suite|bench)(?:\s*\.\s*[A-Za-z]+)*?\s*\.\s*(only)\b/g;

const MENSAJE = "Quita el .only: con él, el resto de las pruebas del archivo no corre.";

export function esArchivoDePrueba(ruta: string): boolean {
  return ARCHIVO_DE_PRUEBA.test(ruta);
}

type Estado = "codigo" | "comentarioDeLinea" | "comentarioDeBloque" | "simple" | "doble" | "plantilla";

/**
 * Reemplaza por espacios los comentarios y los textos entre comillas, conservando los saltos
 * de línea, para que la búsqueda solo vea código.
 * Límites conocidos: no interpreta expresiones regulares literales ni el código dentro de
 * `${}` en una plantilla (lo trata como texto).
 */
function soloCodigo(contenido: string): string {
  let salida = "";
  let estado: Estado = "codigo";

  for (let i = 0; i < contenido.length; i++) {
    const c = contenido[i]!;
    const siguiente = contenido[i + 1];
    const blanco = c === "\n" ? "\n" : " ";

    if (estado === "codigo") {
      if (c === "/" && siguiente === "/") {
        estado = "comentarioDeLinea";
        salida += "  ";
        i++;
      } else if (c === "/" && siguiente === "*") {
        estado = "comentarioDeBloque";
        salida += "  ";
        i++;
      } else if (c === "'" || c === '"' || c === "`") {
        estado = c === "'" ? "simple" : c === '"' ? "doble" : "plantilla";
        salida += " ";
      } else {
        salida += c;
      }
      continue;
    }

    if (estado === "comentarioDeLinea") {
      if (c === "\n") estado = "codigo";
      salida += blanco;
      continue;
    }

    if (estado === "comentarioDeBloque") {
      if (c === "*" && siguiente === "/") {
        estado = "codigo";
        salida += "  ";
        i++;
      } else {
        salida += blanco;
      }
      continue;
    }

    // Dentro de un texto.
    if (c === "\\" && siguiente !== undefined) {
      salida += " " + (siguiente === "\n" ? "\n" : " ");
      i++;
      continue;
    }
    const cierre = estado === "simple" ? "'" : estado === "doble" ? '"' : "`";
    if (c === cierre || (c === "\n" && estado !== "plantilla")) estado = "codigo";
    salida += blanco;
  }

  return salida;
}

/** Números de línea (desde 1) donde hay una prueba marcada con `.only`. */
export function lineasConOnly(contenido: string): number[] {
  const codigo = soloCodigo(contenido);
  const lineas = new Set<number>();

  for (const coincidencia of codigo.matchAll(MARCA)) {
    const posicion = coincidencia.index + coincidencia[0].length - "only".length;
    let linea = 1;
    for (let i = 0; i < posicion; i++) if (codigo[i] === "\n") linea++;
    lineas.add(linea);
  }

  return [...lineas].sort((a, b) => a - b);
}

/** Quita las comillas y los escapes con los que git escribe una ruta con caracteres especiales. */
function rutaSinComillas(ruta: string): string {
  if (!ruta.startsWith('"') || !ruta.endsWith('"') || ruta.length < 2) return ruta;
  const simples: Record<string, string> = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", f: "\f", v: "\v" };
  return ruta
    .slice(1, -1)
    .replace(/\\([0-7]{3}|.)/g, (_todo, e: string) =>
      e.length === 3 ? String.fromCharCode(parseInt(e, 8)) : (simples[e] ?? e),
    );
}

/**
 * Lee la salida de `git diff` (con los prefijos a/ y b/) y devuelve, por archivo, los números
 * de las líneas agregadas en la versión nueva. Los archivos borrados no aparecen.
 */
export function lineasAgregadas(diff: string): Map<string, number[]> {
  const resultado = new Map<string, number[]>();
  let archivo: string | null = null;
  let lineaNueva = 0;
  let quedanNuevas = 0;
  let quedanViejas = 0;

  for (const linea of diff.split("\n")) {
    // Dentro de un bloque, el primer carácter decide. Así una línea agregada cuyo contenido
    // empieza con «++ » no se confunde con una cabecera de archivo.
    if (quedanNuevas > 0 || quedanViejas > 0) {
      if (linea.startsWith("+")) {
        if (archivo !== null) {
          const lista = resultado.get(archivo) ?? [];
          lista.push(lineaNueva);
          resultado.set(archivo, lista);
        }
        lineaNueva++;
        quedanNuevas--;
        continue;
      }
      if (linea.startsWith("-")) {
        quedanViejas--;
        continue;
      }
      if (linea.startsWith(" ")) {
        lineaNueva++;
        quedanNuevas--;
        quedanViejas--;
        continue;
      }
      if (linea.startsWith("\\")) continue; // «\ No newline at end of file»
      quedanNuevas = 0;
      quedanViejas = 0;
    }

    if (linea.startsWith("+++ ")) {
      const ruta = rutaSinComillas(linea.slice(4).replace(/\t$/, ""));
      archivo = ruta.startsWith("b/") ? ruta.slice(2) : null;
      continue;
    }

    const bloque = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(linea);
    if (bloque) {
      quedanViejas = bloque[1] === undefined ? 1 : Number(bloque[1]);
      lineaNueva = Number(bloque[2]);
      quedanNuevas = bloque[3] === undefined ? 1 : Number(bloque[3]);
    }
  }

  return resultado;
}

/**
 * Violaciones de la regla en un diff: líneas agregadas, en archivos de prueba, que marcan una
 * prueba con `.only`. `leer` devuelve el contenido actual del archivo, o null si no se puede leer.
 * Se analiza el archivo completo (para saber qué es comentario) y se reporta solo lo agregado.
 */
export function violacionesDeOnly(diff: string, leer: (ruta: string) => string | null): Violacion[] {
  const violaciones: Violacion[] = [];

  for (const [archivo, agregadas] of lineasAgregadas(diff)) {
    if (!esArchivoDePrueba(archivo)) continue;
    const contenido = leer(archivo);
    if (contenido === null) continue;
    const nuevas = new Set(agregadas);
    for (const linea of lineasConOnly(contenido)) {
      if (nuevas.has(linea)) violaciones.push({ archivo, linea });
    }
  }

  return violaciones;
}

// Un nombre de archivo viene del PR: se escapa para que no pueda cerrar la anotación ni abrir otra.
function escaparPropiedad(valor: string): string {
  return valor
    .replace(/%/g, "%25")
    .replace(/\r/g, "%0D")
    .replace(/\n/g, "%0A")
    .replace(/:/g, "%3A")
    .replace(/,/g, "%2C");
}

/** Anotación de error de GitHub Actions: `::error file=ARCHIVO,line=LINEA::mensaje`. */
export function formatearViolacion(violacion: Violacion): string {
  return `::error file=${escaparPropiedad(violacion.archivo)},line=${violacion.linea}::${MENSAJE}`;
}
