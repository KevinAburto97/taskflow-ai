import { describe, expect, it } from "vitest";
import { TIENDAS_DEMO, USUARIOS_DEMO } from "@/lib/repositorio/datos-demo";
import { AlmacenMemoria } from "@/lib/repositorio/memoria";
import { crearRepositorioMemoria } from "@/lib/repositorio/tiendas-memoria";

// Spec H-03 · equipo de una tienda en el modo demostración. Aquí se comprueba el estado real del
// almacén después de cada operación, no solo la respuesta.
const ana = USUARIOS_DEMO[0]!; // dueña de Tienda Andina
const beto = USUARIOS_DEMO[1]!; // sin tienda
const ANDINA = "tienda-andina";

function preparar() {
  const almacen = new AlmacenMemoria(USUARIOS_DEMO, TIENDAS_DEMO);
  const carla = almacen.crearUsuario("carla@ejemplo.test", "obra2026x")!;
  const de = (usuarioId: string | null) => crearRepositorioMemoria(almacen, usuarioId);
  return { almacen, carla, deAna: de(ana.id), deBeto: de(beto.id), deCarla: de(carla.id), visitante: de(null) };
}

/** El equipo de Tienda Andina visto por su dueña: es la fuente de verdad de cada prueba. */
const equipo = async (t: ReturnType<typeof preparar>) => (await t.deAna.miembros(ANDINA))!.map((m) => [m.correo, m.rol]);

describe("miembros", () => {
  it("C5 · la dueña ve a todo el equipo, con ella primero y el resto en el orden en que se unieron", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.deAna.miembros(ANDINA)).toEqual([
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
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    expect((await t.deCarla.miembros(ANDINA))?.map((m) => m.correo)).toEqual(["ana@ejemplo.test", "carla@ejemplo.test"]);
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no obtiene el equipo", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", rol);
    expect(await t.deBeto.miembros(ANDINA)).toBeNull();
  });

  it("C7 · quien no gestiona la tienda recibe lo mismo que con una tienda que no existe", async () => {
    const t = preparar();
    await t.deBeto.crear({ nombre: "Ferretería El Maestro", slug: "el-maestro" });
    expect(await t.deBeto.miembros(ANDINA)).toBeNull(); // dueña de otra tienda
    expect(await t.deAna.miembros("el-maestro")).toBeNull();
    expect(await t.deCarla.miembros(ANDINA)).toBeNull(); // sin ninguna tienda
    expect(await t.visitante.miembros(ANDINA)).toBeNull(); // sin sesión
    expect(await t.deAna.miembros("no-existe")).toBeNull();
  });
});

describe("agregarMiembro", () => {
  it("C1 · la dueña agrega a una persona registrada y esa persona queda con su rol", async () => {
    const t = preparar();
    expect(await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor")).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", "vendedor"],
    ]);
    // Lo que usa el panel para dejarla entrar con su rol.
    expect(await t.deBeto.miTiendaPorSlug(ANDINA)).toMatchObject({ slug: ANDINA, rol: "vendedor" });
  });

  it("C2 · un admin agrega igual que la dueña", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    expect(await t.deCarla.agregarMiembro(ANDINA, "beto@ejemplo.test", "cliente")).toEqual({ ok: true });
    expect(await equipo(t)).toContainEqual(["beto@ejemplo.test", "cliente"]);
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no agrega a nadie", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", rol);
    const antes = await equipo(t);
    expect(await t.deBeto.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toEqual(antes);
  });

  it("C7 · quien no es de la tienda no agrega a nadie, ni a sí mismo", async () => {
    const t = preparar();
    expect(await t.deBeto.agregarMiembro(ANDINA, "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await t.deBeto.agregarMiembro("no-existe", "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C8 · un correo sin cuenta no agrega a nadie", async () => {
    const t = preparar();
    expect(await t.deAna.agregarMiembro(ANDINA, "nadie@ejemplo.test", "vendedor")).toEqual({ ok: false, motivo: "no_registrada" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C9 · quien ya es miembro no se duplica ni cambia de rol", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor")).toEqual({ ok: false, motivo: "ya_es_miembro" });
    expect(await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "ya_es_miembro" });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", "vendedor"],
    ]);
  });

  it("C9 · la dueña no puede agregarse a sí misma con otro rol", async () => {
    const t = preparar();
    expect(await t.deAna.agregarMiembro(ANDINA, "ana@ejemplo.test", "cliente")).toEqual({ ok: false, motivo: "ya_es_miembro" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C12 · sin sesión no agrega a nadie", async () => {
    const t = preparar();
    expect(await t.visitante.agregarMiembro(ANDINA, "beto@ejemplo.test", "admin")).toEqual({ ok: false, motivo: "sin_sesion" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C15 · ser vendedor de otra tienda no impide crear la propia", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.deBeto.crear({ nombre: "Ferretería El Maestro", slug: "el-maestro" })).toMatchObject({ ok: true });
    expect((await t.deBeto.misTiendas()).map((x) => [x.slug, x.rol])).toEqual([
      [ANDINA, "vendedor"],
      ["el-maestro", "duena"],
    ]);
  });
});

describe("cambiarRol", () => {
  it("C3 · la dueña cambia el rol de un vendedor a admin, y este ya gestiona el equipo", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.deBeto.miembros(ANDINA)).toBeNull();
    expect(await t.deAna.cambiarRol(ANDINA, beto.id, "admin")).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", "admin"],
    ]);
    expect(await t.deBeto.miembros(ANDINA)).not.toBeNull();
  });

  it("C2 · un admin cambia el rol de otro miembro", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.deCarla.cambiarRol(ANDINA, beto.id, "cliente")).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["carla@ejemplo.test", "admin"],
      ["beto@ejemplo.test", "cliente"],
    ]);
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no cambia roles, ni el suyo ni el de otra persona", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", rol);
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "vendedor");
    expect(await t.deBeto.cambiarRol(ANDINA, beto.id, "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await t.deBeto.cambiarRol(ANDINA, t.carla.id, "cliente")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["beto@ejemplo.test", rol],
      ["carla@ejemplo.test", "vendedor"],
    ]);
  });

  it("C10 · ni la dueña ni un admin cambian el rol de la dueña", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    expect(await t.deAna.cambiarRol(ANDINA, ana.id, "admin")).toEqual({ ok: false, motivo: "es_duena" });
    expect(await t.deCarla.cambiarRol(ANDINA, ana.id, "cliente")).toEqual({ ok: false, motivo: "es_duena" });
    expect(await equipo(t)).toContainEqual(["ana@ejemplo.test", "duena"]);
  });

  it("C14 · no cambia el rol de quien no es miembro de la tienda", async () => {
    const t = preparar();
    expect(await t.deAna.cambiarRol(ANDINA, beto.id, "admin")).toEqual({ ok: false, motivo: "no_es_miembro" });
    expect(await t.deAna.cambiarRol(ANDINA, "no-existe", "admin")).toEqual({ ok: false, motivo: "no_es_miembro" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C7 · la dueña de otra tienda no cambia roles en esta", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "vendedor");
    await t.deBeto.crear({ nombre: "Ferretería El Maestro", slug: "el-maestro" });
    expect(await t.deBeto.cambiarRol(ANDINA, t.carla.id, "admin")).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toContainEqual(["carla@ejemplo.test", "vendedor"]);
  });
});

describe("quitarMiembro", () => {
  it("C4 · la dueña quita a un vendedor: sale del equipo, pierde el acceso y conserva su cuenta", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.deAna.quitarMiembro(ANDINA, beto.id)).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
    expect(await t.deBeto.miTiendaPorSlug(ANDINA)).toBeNull();
    expect(t.almacen.verificar("beto@ejemplo.test", "demo2026x")).toMatchObject({ correo: "beto@ejemplo.test" });
  });

  it("C2 · un admin quita a otro miembro", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.deCarla.quitarMiembro(ANDINA, beto.id)).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([
      ["ana@ejemplo.test", "duena"],
      ["carla@ejemplo.test", "admin"],
    ]);
  });

  it("C16 · un admin se quita a sí mismo y deja de ver el panel y el equipo", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    expect(await t.deCarla.quitarMiembro(ANDINA, t.carla.id)).toEqual({ ok: true });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
    expect(await t.deCarla.miTiendaPorSlug(ANDINA)).toBeNull();
    expect(await t.deCarla.miembros(ANDINA)).toBeNull();
    expect(t.almacen.verificar("carla@ejemplo.test", "obra2026x")).toMatchObject({ correo: "carla@ejemplo.test" });
  });

  it.each(["vendedor", "cliente"] as const)("C6 · un %s no quita a nadie", async (rol) => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", rol);
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "vendedor");
    expect(await t.deBeto.quitarMiembro(ANDINA, t.carla.id)).toEqual({ ok: false, motivo: "sin_permiso" });
    expect(await equipo(t)).toContainEqual(["carla@ejemplo.test", "vendedor"]);
  });

  it("C10 · ni la dueña ni un admin quitan a la dueña", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "carla@ejemplo.test", "admin");
    expect(await t.deAna.quitarMiembro(ANDINA, ana.id)).toEqual({ ok: false, motivo: "es_duena" });
    expect(await t.deCarla.quitarMiembro(ANDINA, ana.id)).toEqual({ ok: false, motivo: "es_duena" });
    expect(await equipo(t)).toContainEqual(["ana@ejemplo.test", "duena"]);
  });

  it("C14 · no quita a quien no es miembro de la tienda", async () => {
    const t = preparar();
    expect(await t.deAna.quitarMiembro(ANDINA, beto.id)).toEqual({ ok: false, motivo: "no_es_miembro" });
    expect(await equipo(t)).toEqual([["ana@ejemplo.test", "duena"]]);
  });

  it("C12 · sin sesión no quita a nadie", async () => {
    const t = preparar();
    await t.deAna.agregarMiembro(ANDINA, "beto@ejemplo.test", "vendedor");
    expect(await t.visitante.quitarMiembro(ANDINA, beto.id)).toEqual({ ok: false, motivo: "sin_sesion" });
    expect(await equipo(t)).toContainEqual(["beto@ejemplo.test", "vendedor"]);
  });
});
