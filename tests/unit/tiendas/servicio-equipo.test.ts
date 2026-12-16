import { describe, expect, it, vi } from "vitest";
import {
  MENSAJE_ES_DUENA,
  MENSAJE_NO_ES_MIEMBRO,
  MENSAJE_NO_REGISTRADA,
  MENSAJE_SIN_PERMISO,
  MENSAJE_YA_ES_MIEMBRO,
  agregarMiembro,
  cambiarRol,
  quitarMiembro,
} from "@/lib/tiendas/servicio-equipo";
import type { RepositorioEquipo } from "@/lib/tiendas/tipos";

// Spec H-03 · el servicio se prueba con un repositorio falso: sin red y sin almacén.
const MENSAJE_FALLO = "No pudimos completar la operación. Inténtalo de nuevo.";
const slug = "la-cantera";

type Motivo = "sin_sesion" | "sin_permiso" | "no_registrada" | "ya_es_miembro" | "no_es_miembro" | "es_duena" | "fallo";
const falla = (motivo: Motivo) => vi.fn(async () => ({ ok: false as const, motivo }));

function repositorioFalso(parcial: Partial<RepositorioEquipo> = {}): RepositorioEquipo {
  return {
    miembros: vi.fn(async () => []),
    agregarMiembro: vi.fn(async () => ({ ok: true as const })),
    cambiarRol: vi.fn(async () => ({ ok: true as const })),
    quitarMiembro: vi.fn(async () => ({ ok: true as const })),
    ...parcial,
  };
}

describe("textos de los mensajes", () => {
  it("son los de la spec", () => {
    expect(MENSAJE_NO_REGISTRADA).toBe("Esa persona no está registrada. Pídele que cree su cuenta primero.");
    expect(MENSAJE_YA_ES_MIEMBRO).toBe("Esa persona ya es miembro de la tienda.");
    expect(MENSAJE_SIN_PERMISO).toBe("No tienes permiso para gestionar el equipo de esta tienda");
    expect(MENSAJE_ES_DUENA).toBe("La dueña de la tienda no se puede quitar ni cambiar de rol");
    expect(MENSAJE_NO_ES_MIEMBRO).toBe("Esa persona no es miembro de la tienda");
  });
});

describe("agregarMiembro", () => {
  const entrada = { slug, correo: "  Beto@Ejemplo.test ", rol: "vendedor" };
  const valores = { correo: "Beto@Ejemplo.test", rol: "vendedor" };

  it("C1 y C2 · agrega con el correo normalizado y el rol elegido", async () => {
    const repositorio = repositorioFalso();
    expect(await agregarMiembro(entrada, { repositorio })).toEqual({ ok: true });
    expect(repositorio.agregarMiembro).toHaveBeenCalledWith(slug, "beto@ejemplo.test", "vendedor");
  });

  it("C6 · sin permiso: mensaje y los valores vuelven al formulario", async () => {
    const repositorio = repositorioFalso({ agregarMiembro: falla("sin_permiso") });
    expect(await agregarMiembro(entrada, { repositorio })).toEqual({ ok: false, mensaje: MENSAJE_SIN_PERMISO, valores });
  });

  it("C8 · correo sin cuenta: error en el campo del correo", async () => {
    const repositorio = repositorioFalso({ agregarMiembro: falla("no_registrada") });
    expect(await agregarMiembro(entrada, { repositorio })).toEqual({
      ok: false,
      errores: { correo: MENSAJE_NO_REGISTRADA },
      valores,
    });
  });

  it("C9 · ya es miembro: error en el campo del correo", async () => {
    const repositorio = repositorioFalso({ agregarMiembro: falla("ya_es_miembro") });
    expect(await agregarMiembro(entrada, { repositorio })).toEqual({
      ok: false,
      errores: { correo: MENSAJE_YA_ES_MIEMBRO },
      valores,
    });
  });

  it("C11 · correo y rol inválidos: error en cada campo y no llama al repositorio", async () => {
    const repositorio = repositorioFalso();
    expect(await agregarMiembro({ slug, correo: "beto@", rol: "duena" }, { repositorio })).toEqual({
      ok: false,
      errores: { correo: "Escribe un correo válido, por ejemplo nombre@dominio.com", rol: "Elige un rol válido" },
      valores: { correo: "beto@", rol: "duena" },
    });
    expect(repositorio.agregarMiembro).not.toHaveBeenCalled();
  });

  it("C11 · campos ausentes: indica cuál falta y no llama al repositorio", async () => {
    const repositorio = repositorioFalso();
    expect(await agregarMiembro({ slug, correo: null, rol: null }, { repositorio })).toEqual({
      ok: false,
      errores: { correo: "Escribe tu correo", rol: "Elige un rol válido" },
      valores: { correo: "", rol: "" },
    });
    expect(repositorio.agregarMiembro).not.toHaveBeenCalled();
  });

  it("C12 · con la sesión vencida avisa que no hay sesión", async () => {
    const repositorio = repositorioFalso({ agregarMiembro: falla("sin_sesion") });
    expect(await agregarMiembro(entrada, { repositorio })).toEqual({ ok: false, sinSesion: true });
  });

  it("C13 · fallo del repositorio: mensaje para reintentar", async () => {
    const repositorio = repositorioFalso({ agregarMiembro: falla("fallo") });
    expect(await agregarMiembro(entrada, { repositorio })).toEqual({ ok: false, mensaje: MENSAJE_FALLO, valores });
  });

  it("C13 · si el repositorio lanza un error, no muestra el detalle técnico", async () => {
    const repositorio = repositorioFalso({
      agregarMiembro: vi.fn(async () => {
        throw new Error("connection refused 10.0.0.5:5432");
      }),
    });
    expect(await agregarMiembro(entrada, { repositorio })).toEqual({ ok: false, mensaje: MENSAJE_FALLO, valores });
  });

  it("C13 · si el repositorio no responde a tiempo, deja de esperar", async () => {
    const repositorio = repositorioFalso({ agregarMiembro: vi.fn(() => new Promise<never>(() => {})) });
    expect(await agregarMiembro(entrada, { repositorio, limiteMs: 20 })).toEqual({ ok: false, mensaje: MENSAJE_FALLO, valores });
  });

  // No es un criterio de aceptación: es la limitación temporal de la spec y se borra al integrar la base.
  it("limitación temporal · sin repositorio (DATOS_MODO=supabase) responde con el mensaje de fallo", async () => {
    expect(await agregarMiembro(entrada, { repositorio: null })).toEqual({ ok: false, mensaje: MENSAJE_FALLO, valores });
  });
});

describe("cambiarRol", () => {
  const entrada = { slug, usuarioId: "u-beto", rol: "admin" };

  it("C2 y C3 · cambia el rol", async () => {
    const repositorio = repositorioFalso();
    expect(await cambiarRol(entrada, { repositorio })).toEqual({ ok: true });
    expect(repositorio.cambiarRol).toHaveBeenCalledWith(slug, "u-beto", "admin");
  });

  it.each([
    ["C6 · sin permiso", "sin_permiso", MENSAJE_SIN_PERMISO],
    ["C10 · es la dueña", "es_duena", MENSAJE_ES_DUENA],
    ["C14 · no es miembro", "no_es_miembro", MENSAJE_NO_ES_MIEMBRO],
    ["C13 · fallo", "fallo", MENSAJE_FALLO],
  ] as const)("%s", async (_nombre, motivo, mensaje) => {
    const repositorio = repositorioFalso({ cambiarRol: falla(motivo) });
    expect(await cambiarRol(entrada, { repositorio })).toEqual({ ok: false, mensaje });
  });

  it("C11 · el rol duena no se asigna y no llama al repositorio", async () => {
    const repositorio = repositorioFalso();
    expect(await cambiarRol({ slug, usuarioId: "u-beto", rol: "duena" }, { repositorio })).toEqual({
      ok: false,
      mensaje: "Elige un rol válido",
    });
    expect(repositorio.cambiarRol).not.toHaveBeenCalled();
  });

  it("C14 · sin identificador de persona no llama al repositorio", async () => {
    const repositorio = repositorioFalso();
    expect(await cambiarRol({ slug, usuarioId: null, rol: "admin" }, { repositorio })).toEqual({
      ok: false,
      mensaje: MENSAJE_NO_ES_MIEMBRO,
    });
    expect(repositorio.cambiarRol).not.toHaveBeenCalled();
  });

  it("C12 · con la sesión vencida avisa que no hay sesión", async () => {
    const repositorio = repositorioFalso({ cambiarRol: falla("sin_sesion") });
    expect(await cambiarRol(entrada, { repositorio })).toEqual({ ok: false, sinSesion: true });
  });

  it("C13 · si el repositorio lanza o no responde, mensaje para reintentar", async () => {
    const lanza = repositorioFalso({
      cambiarRol: vi.fn(async () => {
        throw new Error("timeout interno");
      }),
    });
    expect(await cambiarRol(entrada, { repositorio: lanza })).toEqual({ ok: false, mensaje: MENSAJE_FALLO });
    const colgado = repositorioFalso({ cambiarRol: vi.fn(() => new Promise<never>(() => {})) });
    expect(await cambiarRol(entrada, { repositorio: colgado, limiteMs: 20 })).toEqual({ ok: false, mensaje: MENSAJE_FALLO });
  });
});

describe("quitarMiembro", () => {
  const entrada = { slug, usuarioId: "u-beto" };

  it("C2 y C4 · quita al miembro", async () => {
    const repositorio = repositorioFalso();
    expect(await quitarMiembro(entrada, { repositorio })).toEqual({ ok: true });
    expect(repositorio.quitarMiembro).toHaveBeenCalledWith(slug, "u-beto");
  });

  it.each([
    ["C6 · sin permiso", "sin_permiso", MENSAJE_SIN_PERMISO],
    ["C10 · es la dueña", "es_duena", MENSAJE_ES_DUENA],
    ["C14 · no es miembro", "no_es_miembro", MENSAJE_NO_ES_MIEMBRO],
    ["C13 · fallo", "fallo", MENSAJE_FALLO],
  ] as const)("%s", async (_nombre, motivo, mensaje) => {
    const repositorio = repositorioFalso({ quitarMiembro: falla(motivo) });
    expect(await quitarMiembro(entrada, { repositorio })).toEqual({ ok: false, mensaje });
  });

  it("C14 · sin identificador de persona no llama al repositorio", async () => {
    const repositorio = repositorioFalso();
    expect(await quitarMiembro({ slug, usuarioId: "" }, { repositorio })).toEqual({ ok: false, mensaje: MENSAJE_NO_ES_MIEMBRO });
    expect(repositorio.quitarMiembro).not.toHaveBeenCalled();
  });

  it("C12 · con la sesión vencida avisa que no hay sesión", async () => {
    const repositorio = repositorioFalso({ quitarMiembro: falla("sin_sesion") });
    expect(await quitarMiembro(entrada, { repositorio })).toEqual({ ok: false, sinSesion: true });
  });

  it("C13 · si el repositorio lanza un error, mensaje para reintentar", async () => {
    const repositorio = repositorioFalso({
      quitarMiembro: vi.fn(async () => {
        throw new Error("timeout interno");
      }),
    });
    expect(await quitarMiembro(entrada, { repositorio })).toEqual({ ok: false, mensaje: MENSAJE_FALLO });
  });

  it("C13 · si el repositorio no responde a tiempo, deja de esperar", async () => {
    const repositorio = repositorioFalso({ quitarMiembro: vi.fn(() => new Promise<never>(() => {})) });
    expect(await quitarMiembro(entrada, { repositorio, limiteMs: 20 })).toEqual({ ok: false, mensaje: MENSAJE_FALLO });
  });
});
