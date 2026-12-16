// Guardarraíl «no dejar pruebas con .only».
// Uso: node scripts/guardarrailes.mts <rama o commit base>     (por defecto, origin/main)
// Compara el árbol de trabajo con el punto donde la rama se separó de la base, imprime cada
// violación como anotación de GitHub Actions y termina con código 1 si hay alguna
// (2 si no pudo hacer la comparación).
// No usa dependencias: corre con Node 22 sin `npm ci`.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { formatearViolacion, violacionesDeOnly } from "../lib/guardarrailes/sin-only.ts";

// La base llega desde fuera (en el CI, desde los datos del PR): solo se acepta algo con forma
// de rama o commit, que no pueda leerse como una opción de git.
const REFERENCIA = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

function git(argumentos: string[], cwd?: string): string {
  // Sin shell: los argumentos van como lista, nunca como texto de un comando.
  return execFileSync("git", argumentos, { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
}

function terminarConError(mensaje: string): never {
  console.error(`::error::${mensaje}`);
  process.exit(2);
}

const base = process.argv[2] ?? "origin/main";
if (!REFERENCIA.test(base)) terminarConError("La referencia base no tiene forma de rama ni de commit.");

let raiz: string;
let origen: string;
try {
  raiz = git(["rev-parse", "--show-toplevel"]).trim();
  git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`], raiz);
  origen = git(["merge-base", base, "HEAD"], raiz).trim();
} catch {
  terminarConError(`No se pudo comparar con «${base}». ¿Existe esa rama o commit en este repositorio?`);
}

const diff = git(
  [
    "-c",
    "core.quotePath=false",
    "diff",
    "--unified=0",
    "--no-color",
    "--no-ext-diff",
    "--no-textconv",
    "--src-prefix=a/",
    "--dst-prefix=b/",
    origen,
    "--",
  ],
  raiz,
);

function leer(ruta: string): string | null {
  try {
    return readFileSync(join(raiz, ruta), "utf8");
  } catch {
    return null;
  }
}

const violaciones = violacionesDeOnly(diff, leer);
for (const violacion of violaciones) console.log(formatearViolacion(violacion));

if (violaciones.length > 0) {
  console.error(`Guardarraíl «sin .only»: ${violaciones.length} violación(es).`);
  process.exit(1);
}
console.log("Guardarraíl «sin .only»: sin violaciones.");
