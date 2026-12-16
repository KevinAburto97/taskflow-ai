import { describe, expect, it } from "vitest";
import { TIENDAS_DEMO, USUARIOS_DEMO } from "@/lib/repositorio/datos-demo";
import { AlmacenMemoria } from "@/lib/repositorio/memoria";
import { crearRepositorioMemoria } from "@/lib/repositorio/tiendas-memoria";

// Spec H-02 · repositorio de tiendas del modo demostración.
const ana = USUARIOS_DEMO[0]!;
const beto = USUARIOS_DEMO[1]!;

function preparar() {
  const almacen = new AlmacenMemoria(USUARIOS_DEMO, TIENDAS_DEMO);
  return {
    almacen,
    deAna: crearRepositorioMemoria(almacen, ana.id),
    deBeto: crearRepositorioMemoria(almacen, beto.id),
    visitante: crearRepositorioMemoria(almacen, null),
  };
}

describe("datos de ejemplo (regla 20)", () => {
  it("Ana es dueña de Andamio Sur y Beto no tiene tienda", async () => {
    const t = preparar();
    expect(await t.deAna.misTiendas()).toEqual([
      { id: expect.any(String), nombre: "Andamio Sur", slug: "andamio-sur", rol: "duena" },
    ]);
    expect(await t.deBeto.misTiendas()).toEqual([]);
  });
});

describe("crear", () => {
  it("C1 · crea la tienda y deja a quien la crea como dueña", async () => {
    const t = preparar();
    const r = await t.deBeto.crear({ nombre: "Ferretería La Cantera", slug: "la-cantera" });
    expect(r).toEqual({ ok: true, tienda: { nombre: "Ferretería La Cantera", slug: "la-cantera" } });
    expect(await t.deBeto.misTiendas()).toEqual([
      { id: expect.any(String), nombre: "Ferretería La Cantera", slug: "la-cantera", rol: "duena" },
    ]);
    // C16 · su página pública existe desde ese momento, también para un visitante.
    expect(await t.visitante.publicaPorSlug("la-cantera")).toEqual({ nombre: "Ferretería La Cantera", slug: "la-cantera" });
  });

  it("C4 · no crea una tienda con un identificador en uso, ni una membresía", async () => {
    const t = preparar();
    expect(await t.deBeto.crear({ nombre: "Copia", slug: "andamio-sur" })).toEqual({ ok: false, motivo: "slug_en_uso" });
    expect(await t.deBeto.misTiendas()).toEqual([]);
    expect(await t.visitante.publicaPorSlug("andamio-sur")).toEqual({ nombre: "Andamio Sur", slug: "andamio-sur" });
  });

  it("C14 · sin sesión no crea nada", async () => {
    const t = preparar();
    expect(await t.visitante.crear({ nombre: "Sin dueña", slug: "sin-duena" })).toEqual({ ok: false, motivo: "sin_sesion" });
    expect(await t.visitante.publicaPorSlug("sin-duena")).toBeNull();
  });
});

describe("página pública", () => {
  it("C3 · cualquiera obtiene el nombre y el identificador, y nada más", async () => {
    const t = preparar();
    expect(await t.visitante.publicaPorSlug("andamio-sur")).toEqual({ nombre: "Andamio Sur", slug: "andamio-sur" });
    expect(await t.deBeto.publicaPorSlug("andamio-sur")).toEqual({ nombre: "Andamio Sur", slug: "andamio-sur" });
  });

  it("C3 · un identificador que no existe da null", async () => {
    expect(await preparar().visitante.publicaPorSlug("no-existe")).toBeNull();
  });

  it("C15 · un visitante no obtiene ninguna tienda en la lista", async () => {
    const t = preparar();
    expect(await t.visitante.misTiendas()).toEqual([]);
    expect(await t.visitante.miTiendaPorSlug("andamio-sur")).toBeNull();
  });
});

describe("aislamiento entre tiendas", () => {
  it("C5 y C16 · cada dueña solo ve la suya", async () => {
    const t = preparar();
    await t.deBeto.crear({ nombre: "Ferretería La Cantera", slug: "la-cantera" });

    expect((await t.deAna.misTiendas()).map((x) => x.slug)).toEqual(["andamio-sur"]);
    expect((await t.deBeto.misTiendas()).map((x) => x.slug)).toEqual(["la-cantera"]);
    expect(await t.deAna.miTiendaPorSlug("la-cantera")).toBeNull();
    expect(await t.deBeto.miTiendaPorSlug("andamio-sur")).toBeNull();
    expect(await t.deAna.miTiendaPorSlug("andamio-sur")).toMatchObject({ slug: "andamio-sur", rol: "duena" });
  });

  it("C5 · la tienda ajena y la que no existe responden igual", async () => {
    const t = preparar();
    expect(await t.deBeto.miTiendaPorSlug("andamio-sur")).toEqual(await t.deBeto.miTiendaPorSlug("no-existe"));
  });

  it("C10 · un cliente de la tienda la ve con su rol, para que el panel pueda negarle el acceso", async () => {
    const t = preparar();
    const andamio = (await t.deAna.misTiendas())[0]!;
    t.almacen.agregarMiembro(andamio.id, beto.id, "cliente");
    expect(await t.deBeto.miTiendaPorSlug("andamio-sur")).toMatchObject({ rol: "cliente" });
  });

  it("C12 · un cliente de otra tienda puede crear la suya", async () => {
    const t = preparar();
    const andamio = (await t.deAna.misTiendas())[0]!;
    t.almacen.agregarMiembro(andamio.id, beto.id, "cliente");
    expect(await t.deBeto.crear({ nombre: "Ferretería La Cantera", slug: "la-cantera" })).toMatchObject({ ok: true });
    expect((await t.deBeto.misTiendas()).map((x) => [x.slug, x.rol])).toEqual([
      ["andamio-sur", "cliente"],
      ["la-cantera", "duena"],
    ]);
  });

  it("un almacén sin tiendas de ejemplo sigue funcionando (compatibilidad con H-01)", async () => {
    const almacen = new AlmacenMemoria(USUARIOS_DEMO);
    expect(await crearRepositorioMemoria(almacen, ana.id).misTiendas()).toEqual([]);
  });
});
