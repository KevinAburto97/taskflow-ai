import { describe, expect, it } from "vitest";
import { USUARIOS_DEMO } from "@/lib/repositorio/datos-demo";
import { AlmacenMemoria } from "@/lib/repositorio/memoria";

const nuevo = () => new AlmacenMemoria(USUARIOS_DEMO);

describe("AlmacenMemoria", () => {
  it("trae las cuentas de ejemplo y verifica su contraseña", () => {
    const almacen = nuevo();
    expect(USUARIOS_DEMO.map((u) => u.correo)).toEqual(["ana@ejemplo.test", "beto@ejemplo.test"]);
    expect(almacen.verificar("ana@ejemplo.test", "demo2026x")).toMatchObject({ correo: "ana@ejemplo.test" });
  });

  it("rechaza una contraseña incorrecta y un correo sin cuenta", () => {
    const almacen = nuevo();
    expect(almacen.verificar("ana@ejemplo.test", "otra2026x")).toBeNull();
    expect(almacen.verificar("nadie@ejemplo.test", "demo2026x")).toBeNull();
  });

  it("crea una cuenta nueva y no permite repetir el correo", () => {
    const almacen = nuevo();
    const creada = almacen.crearUsuario("carla@ejemplo.test", "obra2026x");
    expect(creada).toMatchObject({ correo: "carla@ejemplo.test" });
    expect(almacen.crearUsuario("carla@ejemplo.test", "distinta2026x")).toBeNull();
    expect(almacen.verificar("carla@ejemplo.test", "obra2026x")).not.toBeNull();
    expect(almacen.verificar("carla@ejemplo.test", "distinta2026x")).toBeNull();
  });

  it("no guarda ninguna contraseña en claro", () => {
    const almacen = nuevo();
    almacen.crearUsuario("carla@ejemplo.test", "obra2026x");
    const volcado = JSON.stringify(almacen.volcarParaPruebas());
    expect(volcado).not.toContain("obra2026x");
    expect(volcado).not.toContain("demo2026x");
  });

  it("abre una sesión con un identificador que no se puede adivinar y la resuelve", () => {
    const almacen = nuevo();
    const ana = almacen.verificar("ana@ejemplo.test", "demo2026x");
    const a = almacen.abrirSesion(ana!.id);
    const b = almacen.abrirSesion(ana!.id);
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(32);
    expect(almacen.usuarioDeSesion(a)).toMatchObject({ correo: "ana@ejemplo.test" });
  });

  it("no reconoce una sesión inventada, vacía o ya cerrada (C16)", () => {
    const almacen = nuevo();
    const ana = almacen.verificar("ana@ejemplo.test", "demo2026x");
    const sesion = almacen.abrirSesion(ana!.id);
    expect(almacen.usuarioDeSesion("inventada")).toBeNull();
    expect(almacen.usuarioDeSesion(undefined)).toBeNull();
    expect(almacen.usuarioDeSesion("")).toBeNull();
    almacen.cerrarSesion(sesion);
    expect(almacen.usuarioDeSesion(sesion)).toBeNull();
  });

  it("un almacén nuevo no conoce las sesiones del anterior (reinicio del servidor, C16)", () => {
    const antes = nuevo();
    const sesion = antes.abrirSesion(antes.verificar("ana@ejemplo.test", "demo2026x")!.id);
    expect(nuevo().usuarioDeSesion(sesion)).toBeNull();
  });
});
