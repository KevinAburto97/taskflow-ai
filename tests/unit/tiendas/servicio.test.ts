import { describe, expect, it, vi } from "vitest";
import {
  MENSAJE_SIN_BASE,
  MENSAJE_SLUG_EN_USO,
  MENSAJE_YA_TIENES_TIENDA,
  crearTienda,
} from "@/lib/tiendas/servicio";
import type { RepositorioTiendas, TiendaConRol } from "@/lib/tiendas/tipos";

// Spec H-02 · el servicio se prueba con un repositorio falso: sin red y sin almacén.
const MENSAJE_FALLO = "No pudimos completar la operación. Inténtalo de nuevo.";

function repositorioFalso(parcial: Partial<RepositorioTiendas> = {}) {
  const repositorio: RepositorioTiendas = {
    crear: vi.fn(async ({ nombre, slug }) => ({ ok: true as const, tienda: { nombre, slug } })),
    misTiendas: vi.fn(async () => [] as TiendaConRol[]),
    publicaPorSlug: vi.fn(async () => null),
    miTiendaPorSlug: vi.fn(async () => null),
    ...parcial,
  };
  return repositorio;
}

const entrada = { nombre: "Ferretería El Maestro", slug: "el-maestro" };

describe("crearTienda", () => {
  it("C1 · crea la tienda y lleva al panel", async () => {
    const repositorio = repositorioFalso();
    const r = await crearTienda(entrada, { repositorio });
    expect(r).toEqual({ ok: true, destino: "/tienda/el-maestro/panel" });
    expect(repositorio.crear).toHaveBeenCalledWith({ nombre: "Ferretería El Maestro", slug: "el-maestro" });
  });

  it("C2 · envía al repositorio el identificador ya convertido", async () => {
    const repositorio = repositorioFalso();
    const r = await crearTienda({ nombre: "Mi tienda", slug: "Mi Tienda" }, { repositorio });
    expect(r).toEqual({ ok: true, destino: "/tienda/mi-tienda/panel" });
    expect(repositorio.crear).toHaveBeenCalledWith({ nombre: "Mi tienda", slug: "mi-tienda" });
  });

  it("C4 · identificador en uso: error en el campo y los valores vuelven al formulario", async () => {
    const repositorio = repositorioFalso({ crear: vi.fn(async () => ({ ok: false as const, motivo: "slug_en_uso" as const })) });
    const r = await crearTienda({ nombre: "  Otra tienda ", slug: "Tienda Andina" }, { repositorio });
    expect(r).toEqual({
      ok: false,
      errores: { slug: MENSAJE_SLUG_EN_USO },
      valores: { nombre: "Otra tienda", slug: "tienda-andina" },
    });
    expect(MENSAJE_SLUG_EN_USO).toBe("Ese identificador ya está en uso. Prueba con otro.");
  });

  it("C6 · con datos inválidos muestra el error del campo y no llama al repositorio", async () => {
    const repositorio = repositorioFalso();
    const r = await crearTienda({ nombre: "a", slug: "a!" }, { repositorio });
    expect(r).toEqual({
      ok: false,
      errores: {
        nombre: "El nombre debe tener entre 2 y 80 caracteres",
        slug: "El identificador debe tener entre 3 y 40 caracteres, entre letras, números y guiones",
      },
      valores: { nombre: "a", slug: "a" },
    });
    expect(repositorio.misTiendas).not.toHaveBeenCalled();
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  it("C7 · campos vacíos o ausentes: indica cuál falta y no llama al repositorio", async () => {
    const repositorio = repositorioFalso();
    const r = await crearTienda({ nombre: null, slug: "   " }, { repositorio });
    expect(r).toMatchObject({
      ok: false,
      errores: {
        nombre: "Escribe el nombre de la tienda",
        slug: "Escribe un identificador para la dirección de tu tienda",
      },
      valores: { nombre: "", slug: "" },
    });
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  it("C11 · quien ya es dueña de una tienda no crea otra", async () => {
    const repositorio = repositorioFalso({
      misTiendas: vi.fn(async () => [{ id: "t1", nombre: "Tienda Andina", slug: "tienda-andina", rol: "duena" as const }]),
    });
    const r = await crearTienda(entrada, { repositorio });
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_YA_TIENES_TIENDA });
    expect(MENSAJE_YA_TIENES_TIENDA).toBe("Ya tienes una tienda");
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  it.each(["cliente", "vendedor", "admin"] as const)("C12 · ser %s de otra tienda no impide crear la propia", async (rol) => {
    const repositorio = repositorioFalso({
      misTiendas: vi.fn(async () => [{ id: "t1", nombre: "Tienda Andina", slug: "tienda-andina", rol }]),
    });
    expect(await crearTienda(entrada, { repositorio })).toEqual({ ok: true, destino: "/tienda/el-maestro/panel" });
  });

  it("C13 · si el repositorio responde con fallo, muestra el mensaje para reintentar", async () => {
    const repositorio = repositorioFalso({ crear: vi.fn(async () => ({ ok: false as const, motivo: "fallo" as const })) });
    const r = await crearTienda(entrada, { repositorio });
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO, valores: { nombre: "Ferretería El Maestro", slug: "el-maestro" } });
  });

  it("C13 · si el repositorio lanza un error, no muestra el detalle técnico", async () => {
    const repositorio = repositorioFalso({
      crear: vi.fn(async () => {
        throw new Error("connection refused 10.0.0.5:5432");
      }),
    });
    const r = await crearTienda(entrada, { repositorio });
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO });
    expect(JSON.stringify(r)).not.toContain("connection refused");
  });

  it("C13 · si el repositorio no responde a tiempo, deja de esperar", async () => {
    const repositorio = repositorioFalso({ crear: vi.fn(() => new Promise<never>(() => {})) });
    const r = await crearTienda(entrada, { repositorio, limiteMs: 20 });
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO });
  });

  it("C13 · sin otro valor, el límite de espera es de 10 segundos", async () => {
    vi.useFakeTimers();
    try {
      const repositorio = repositorioFalso({ crear: vi.fn(() => new Promise<never>(() => {})) });
      let r: Awaited<ReturnType<typeof crearTienda>> | undefined;
      const espera = crearTienda(entrada, { repositorio }).then((resultado) => {
        r = resultado;
      });
      await vi.advanceTimersByTimeAsync(9_999);
      expect(r).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      await espera;
      expect(r).toEqual({ ok: false, mensaje: MENSAJE_FALLO, valores: entrada });
    } finally {
      vi.useRealTimers();
    }
  });

  it("C13 · el límite cuenta para toda la operación, no para cada consulta", async () => {
    vi.useFakeTimers();
    try {
      const tras = <T,>(ms: number, valor: T) => new Promise<T>((resolver) => setTimeout(() => resolver(valor), ms));
      // Dos consultas de 6 segundos: cada una cabe en el límite, las dos juntas no.
      const repositorio = repositorioFalso({
        misTiendas: vi.fn(() => tras(6_000, [] as TiendaConRol[])),
        crear: vi.fn(() => tras(6_000, { ok: true as const, tienda: { nombre: "Ferretería El Maestro", slug: "el-maestro" } })),
      });
      let r: Awaited<ReturnType<typeof crearTienda>> | undefined;
      void crearTienda(entrada, { repositorio }).then((resultado) => {
        r = resultado;
      });
      await vi.advanceTimersByTimeAsync(10_000);
      expect(r).toEqual({ ok: false, mensaje: MENSAJE_FALLO, valores: entrada });
    } finally {
      vi.useRealTimers();
    }
  });

  it("C13 · si la consulta de «mis tiendas» no responde, deja de esperar y no crea nada", async () => {
    const repositorio = repositorioFalso({ misTiendas: vi.fn(() => new Promise<never>(() => {})) });
    const r = await crearTienda(entrada, { repositorio, limiteMs: 20 });
    expect(r).toEqual({ ok: false, mensaje: MENSAJE_FALLO, valores: entrada });
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  it("C13 · si no se puede saber si ya tiene tienda, no crea nada", async () => {
    const repositorio = repositorioFalso({
      misTiendas: vi.fn(async () => {
        throw new Error("timeout");
      }),
    });
    const r = await crearTienda(entrada, { repositorio });
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO });
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  it("C14 · con la sesión vencida avisa que no hay sesión", async () => {
    const repositorio = repositorioFalso({ crear: vi.fn(async () => ({ ok: false as const, motivo: "sin_sesion" as const })) });
    expect(await crearTienda(entrada, { repositorio })).toEqual({ ok: false, sinSesion: true });
  });

  // No es un criterio de aceptación: es la limitación temporal de la spec y se borra al integrar la base.
  it("limitación temporal · sin repositorio (DATOS_MODO=supabase) avisa y no crea nada", async () => {
    const r = await crearTienda(entrada, { repositorio: null });
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_SIN_BASE });
    expect(MENSAJE_SIN_BASE).toBe("Crear una tienda con Supabase todavía no está disponible");
  });
});
