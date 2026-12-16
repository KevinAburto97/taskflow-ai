import { describe, expect, it } from "vitest";
import { TIENDAS_DEMO, USUARIOS_DEMO } from "@/lib/repositorio/datos-demo";
import { AlmacenMemoria } from "@/lib/repositorio/memoria";
import { crearRepositorioMemoria } from "@/lib/repositorio/tiendas-memoria";

// Spec H-03 · equipo de una tienda en el modo demostración. Aquí se comprueba el estado real del
// almacén después de cada operación, no solo la respuesta.
const ana = USUARIOS_DEMO[0]!; // dueña de Andamio Sur
const beto = USUARIOS_DEMO[1]!; // sin tienda
const ANDAMIO = "andamio-sur";

function preparar() {
  const almacen = new AlmacenMemoria(USUARIOS_DEMO, TIENDAS_DEMO);
  const carla = almacen.crearUsuario("carla@ejemplo.test", "obra2026x")!;
  const de = (usuarioId: string | null) => crearRepositorioMemoria(almacen, usuarioId);
  return { almacen, carla, deAna: de(ana.id), deBeto: de(beto.id), deCarla: de(carla.id), visitante: de(null) };
}

/** El equipo de Andamio Sur visto por su dueña: es la fuente de verdad de cada prueba. */
const equipo = async (t: ReturnType<typeof preparar>) => (await t.deAna.miembros(ANDAMIO))!.map((m) => [m.correo, m.rol]);

describe("miembros", () => {
  it("C5 · la dueña ve a todo el equipo, con ella primero y el resto en el orden en que se unieron", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.deAna.miembros(ANDAMIO)).toEqual([
      { usuarioId: ana.id, correo: "ana@ejemplo.test", rol: "duena" },
      { usuarioId: t.carla.id, correo: "carla@ejemplo.test", rol: "admin" },
      { usuarioId: beto.id, correo: "beto@ejemplo.test", rol: "vendedor" },
    ]);
  });

  it("C5 · la dueña va primero aunque no haya sido la primera en unirse", async () => {
    const almacen = new AlmacenMemoria(USUARIOS_DEMO, [
      {
        id: "t-desordenada",
        nombre: "Tienda desordenada",
        slug: "desordenada",
        miembros: [
          { usuarioId: beto.id, rol: "vendedor" },
          { usuarioId: ana.id, rol: "duena" },
        ],
      },
    ]);
    const miembros = await crearRepositorioMemoria(almacen, ana.id).miembros("desordenada");
    expect(miembros?.map((m) => [m.correo, m.rol])).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", "vendedor"],
    ]);
  });

  it("C2 · un admin también ve el equipo", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    expect((await t.deCarla.miembros(ANDAMIO))?.map((m) => m.correo)).toEqual(["ana@ejemplo.test", "carla@ejemplo.test"]);
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no obtiene el equipo", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", rol);
    expect(await t.deBeto.miembros(ANDAMIO)).toBeNull();
  });

  it("C7 · quien no gestiona la tienda recibe lo mismo que con una tienda que no existe", async () => {
    const t = preparar();
    await t.deBeto.crear({ nombre: "Ferretería La Cantera", slug: "la-cantera" });
    expect(await t.deBeto.miembros(ANDAMIO)).toBeNull(); // dueña de otra tienda
    expect(await t.deAna.miembros("la-cantera")).toBeNull();
    expect(await t.deCarla.miembros(ANDAMIO)).toBeNull(); // sin ninguna tienda
    expect(await t.visitante.miembros(ANDAMIO)).toBeNull(); // sin sesión
    expect(await t.deAna.miembros("no-existe")).toBeNull();
  });
});

describe("agregarMiembro", () => {
  it("C1 · la dueña agrega a una persona registrada y esa persona queda con su rol", async () => {
    const t = preparar();
    expect(await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor")).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", "vendedor"],
    ]);
    // Lo que usa el panel para dejarla entrar con su rol.
    expect(await t.deBeto.miTiendaPorSlug(ANDAMIO)).toMatchObject({ slug: ANDAMIO, rol: "vendedor" });
  });

  it("C2 · un admin agrega igual que la dueña", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    expect(await t.deCarla.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "cliente")).toEqual({ ok: true });
    expect(await equipo(t)).toContainEqual(["beto@ejemplo.test", "cliente"]);
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no agrega a nadie", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", rol);
    const antes = await equipo(t);
    expect(await t.deBeto.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toEqual(antes);
  });

  it("C7 · quien no es de la tienda no agrega a nadie, ni a sí mismo", async () => {
    const t = preparar();
    expect(await t.deBeto.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await t.deBeto.agregarMiembro("no-existe", "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C8 · un correo sin cuenta no agrega a nadie", async () => {
    const t = preparar();
    expect(await t.deAna.agregarMiembro(ANDAMIO, "nadie@ejemplo.test", "vendedor")).toEqual({ ok: false, motivo: "no_registrada" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C9 · quien ya es miembro no se duplica ni cambia de rol", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor")).toEqual({ ok: false, motivo: "ya_es_miembro" });
    expect(await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "ya_es_miembro" });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", "vendedor"],
    ]);
  });

  it("C9 · la dueña no puede agregarse a sí misma con otro rol", async () => {
    const t = preparar();
    expect(await t.deAna.agregarMiembro(ANDAMIO, "ana@ejemplo.test", "cliente")).toEqual({ ok: false, motivo: "ya_es_miembro" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C12 · sin sesión no agrega a nadie", async () => {
    const t = preparar();
    expect(await t.visitante.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_sesion" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C15 · ser vendedor de otra tienda no impide crear la propia", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.deBeto.crear({ nombre: "Ferretería La Cantera", slug: "la-cantera" })).toMatchObject({ ok: true });
    expect((await t.deBeto.misTiendas()).map((x) => [x.slug, x.rol])).toEqual([
      [ANDAMIO, "vendedor"],
      ["la-cantera", "duena"],
    ]);
  });
});

describe("cambiarRol", () => {
  it("C3 · la dueña cambia el rol de un vendedor a admin, y este ya gestiona el equipo", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.deBeto.miembros(ANDAMIO)).toBeNull();
    expect(await t.deAna.cambiarRol(ANDAMIO, beto.id, "admin")).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", "admin"],
    ]);
    expect(await t.deBeto.miembros(ANDAMIO)).not.toBeNull();
  });

  it("C2 · un admin cambia el rol de otro miembro", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.deCarla.cambiarRol(ANDAMIO, beto.id, "cliente")).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["carla@ejemplo.test", "admin"],
      ["beto@ejemplo.test", "cliente"],
    ]);
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no cambia roles, ni el suyo ni el de otra persona", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", rol);
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "vendedor");
    expect(await t.deBeto.cambiarRol(ANDAMIO, beto.id, "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await t.deBeto.cambiarRol(ANDAMIO, t.carla.id, "cliente")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", rol],
      ["carla@ejemplo.test", "vendedor"],
    ]);
  });

  it("C10 · ni la dueña ni un admin cambian el rol de la dueña", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    expect(await t.deAna.cambiarRol(ANDAMIO, ana.id, "admin")).toEqual({ ok: false, motivo: "es_duena" });
    expect(await t.deCarla.cambiarRol(ANDAMIO, ana.id, "cliente")).toEqual({ ok: false, motivo: "es_duena" });
    expect(await equipo(t)).toContainEqual(["ana@ejemplo.test", "duena"]);
  });

  it("C14 · no cambia el rol de quien no es miembro de la tienda", async () => {
    const t = preparar();
    expect(await t.deAna.cambiarRol(ANDAMIO, beto.id, "admin")).toEqual({ ok: false, motivo: "no_es_miembro" });
    expect(await t.deAna.cambiarRol(ANDAMIO, "no-existe", "admin")).toEqual({ ok: false, motivo: "no_es_miembro" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C7 · la dueña de otra tienda no cambia roles en esta", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "vendedor");
    await t.deBeto.crear({ nombre: "Ferretería La Cantera", slug: "la-cantera" });
    expect(await t.deBeto.cambiarRol(ANDAMIO, t.carla.id, "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toContainEqual(["carla@ejemplo.test", "vendedor"]);
  });
});

describe("quitarMiembro", () => {
  it("C4 · la dueña quita a un vendedor: sale del equipo, pierde el acceso y conserva su cuenta", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.deAna.quitarMiembro(ANDAMIO, beto.id)).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
    expect(await t.deBeto.miTiendaPorSlug(ANDAMIO)).toBeNull();
    expect(t.almacen.verificar("beto@ejemplo.test", "demo2026x")).toMatchObject({ correo: "beto@ejemplo.test" });
  });

  it("C2 · un admin quita a otro miembro", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.deCarla.quitarMiembro(ANDAMIO, beto.id)).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["carla@ejemplo.test", "admin"],
    ]);
  });

  it("C16 · un admin se quita a sí mismo y deja de ver el panel y el equipo", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    expect(await t.deCarla.quitarMiembro(ANDAMIO, t.carla.id)).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
    expect(await t.deCarla.miTiendaPorSlug(ANDAMIO)).toBeNull();
    expect(await t.deCarla.miembros(ANDAMIO)).toBeNull();
    expect(t.almacen.verificar("carla@ejemplo.test", "obra2026x")).toMatchObject({ correo: "carla@ejemplo.test" });
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no quita a nadie", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", rol);
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "vendedor");
    expect(await t.deBeto.quitarMiembro(ANDAMIO, t.carla.id)).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toContainEqual(["carla@ejemplo.test", "vendedor"]);
  });

  it("C10 · ni la dueña ni un admin quitan a la dueña", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "carla@ejemplo.test", "admin");
    expect(await t.deAna.quitarMiembro(ANDAMIO, ana.id)).toEqual({ ok: false, motivo: "es_duena" });
    expect(await t.deCarla.quitarMiembro(ANDAMIO, ana.id)).toEqual({ ok: false, motivo: "es_duena" });
    expect(await equipo(t)).toContainEqual(["ana@ejemplo.test", "duena"]);
  });

  it("C14 · no quita a quien no es miembro de la tienda", async () => {
    const t = preparar();
    expect(await t.deAna.quitarMiembro(ANDAMIO, beto.id)).toEqual({ ok: false, motivo: "no_es_miembro" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C12 · sin sesión no quita a nadie", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDAMIO, "beto@ejemplo.test", "vendedor");
    expect(await t.visitante.quitarMiembro(ANDAMIO, beto.id)).toEqual({ ok: false, motivo: "sin_sesion" });
    expect(await equipo(t)).toContainEqual(["beto@ejemplo.test", "vendedor"]);
  });
});
