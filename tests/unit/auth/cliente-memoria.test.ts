import { describe, expect, it } from "vitest";
import { crearClienteMemoria, usuarioDeCookies, type CookiesSesion } from "@/lib/auth/cliente-memoria";
import { COOKIE_SESION_DEMO } from "@/lib/auth/rutas";
import {
  MENSAJE_CORREO_EN_USO,
  MENSAJE_CREDENCIALES,
  cerrarSesion,
  iniciarSesion,
  registrar,
  type DependenciasAuth,
} from "@/lib/auth/servicio";
import { USUARIOS_DEMO } from "@/lib/repositorio/datos-demo";
import { AlmacenMemoria } from "@/lib/repositorio/memoria";

// El servicio real contra el cliente de demostración: sin Supabase, sin red.
function preparar() {
  const almacen = new AlmacenMemoria(USUARIOS_DEMO);
  const tarro = new Map<string, string>();
  const cookies: CookiesSesion = {
    get: (nombre) => tarro.get(nombre),
    set: (nombre, valor) => void tarro.set(nombre, valor),
    delete: (nombre) => void tarro.delete(nombre),
  };
  const deps: DependenciasAuth = { disponible: true, obtenerCliente: async () => crearClienteMemoria(almacen, cookies) };
  return { almacen, tarro, cookies, deps, usuario: () => usuarioDeCookies(almacen, cookies) };
}

const CARLA = { correo: "carla@ejemplo.test", contrasena: "obra2026x" };

describe("modo demostración", () => {
  it("inicia sesión con una cuenta de ejemplo (C15)", async () => {
    const t = preparar();
    expect(await iniciarSesion({ correo: "ana@ejemplo.test", contrasena: "demo2026x" }, t.deps)).toEqual({ ok: true, destino: "/" });
    expect(t.usuario()).toMatchObject({ correo: "ana@ejemplo.test" });
  });

  it("registra una cuenta nueva y deja la sesión iniciada (C1)", async () => {
    const t = preparar();
    expect(await registrar(CARLA, t.deps)).toEqual({ ok: true, destino: "/" });
    expect(t.usuario()).toMatchObject({ correo: "carla@ejemplo.test" });
  });

  it("cierra la sesión y borra la cookie (C3)", async () => {
    const t = preparar();
    await registrar(CARLA, t.deps);
    const sesion = t.tarro.get(COOKIE_SESION_DEMO);
    expect(await cerrarSesion(t.deps)).toEqual({ ok: true, destino: "/" });
    expect(t.usuario()).toBeNull();
    expect(t.tarro.has(COOKIE_SESION_DEMO)).toBe(false);
    // La sesión anterior tampoco vale si alguien conserva la cookie
    expect(t.almacen.usuarioDeSesion(sesion)).toBeNull();
  });

  it("vuelve a entrar con la cuenta registrada (C2)", async () => {
    const t = preparar();
    await registrar(CARLA, t.deps);
    await cerrarSesion(t.deps);
    expect(await iniciarSesion(CARLA, t.deps)).toEqual({ ok: true, destino: "/" });
    expect(t.usuario()).toMatchObject({ correo: "carla@ejemplo.test" });
  });

  it("da el mismo mensaje con contraseña incorrecta y con correo sin cuenta, sin sesión (C4)", async () => {
    const t = preparar();
    const malaClave = await iniciarSesion({ correo: "ana@ejemplo.test", contrasena: "incorrecta1" }, t.deps);
    const sinCuenta = await iniciarSesion({ correo: "nadie@ejemplo.test", contrasena: "demo2026x" }, t.deps);
    expect(malaClave).toMatchObject({ ok: false, mensaje: MENSAJE_CREDENCIALES });
    expect(sinCuenta).toMatchObject({ ok: false, mensaje: MENSAJE_CREDENCIALES });
    expect(t.usuario()).toBeNull();
  });

  it("no crea una segunda cuenta con un correo de ejemplo en otras mayúsculas (C7)", async () => {
    const t = preparar();
    const r = await registrar({ correo: "Ana@Ejemplo.test", contrasena: "otra2026x" }, t.deps);
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_CORREO_EN_USO });
    expect(t.usuario()).toBeNull();
    expect(t.almacen.verificar("ana@ejemplo.test", "demo2026x")).not.toBeNull();
    expect(t.almacen.verificar("ana@ejemplo.test", "otra2026x")).toBeNull();
  });

  it("no reconoce una cookie de sesión inventada (C16)", () => {
    const t = preparar();
    t.tarro.set(COOKIE_SESION_DEMO, "inventada");
    expect(t.usuario()).toBeNull();
  });

  it("iniciar sesión de nuevo cierra la sesión anterior", async () => {
    const t = preparar();
    await iniciarSesion({ correo: "ana@ejemplo.test", contrasena: "demo2026x" }, t.deps);
    const primera = t.tarro.get(COOKIE_SESION_DEMO);
    await iniciarSesion({ correo: "beto@ejemplo.test", contrasena: "demo2026x" }, t.deps);
    expect(t.usuario()).toMatchObject({ correo: "beto@ejemplo.test" });
    expect(t.almacen.usuarioDeSesion(primera)).toBeNull();
  });
});
