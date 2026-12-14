import { afterEach, describe, expect, it, vi } from "vitest";
import { REGLA_CONTRASENA } from "@/lib/auth/esquemas";
import {
  MENSAJE_CORREO_EN_USO,
  MENSAJE_CREDENCIALES,
  MENSAJE_DEMASIADOS_INTENTOS,
  MENSAJE_FALLO,
  MENSAJE_SIN_SUPABASE,
  cerrarSesion,
  iniciarSesion,
  registrar,
  type ClienteAuth,
  type DependenciasAuth,
} from "@/lib/auth/servicio";

// Supabase Auth falso, en memoria: sin red y sin claves.
type Falla = "error" | "excepcion" | "limite" | "colgado";

function crearAuthFalso(opciones: { falla?: Falla } = {}) {
  const cuentas = new Map<string, string>();
  const llamadas: string[] = [];
  let sesion: string | null = null;

  const fallar = () => {
    if (opciones.falla === "excepcion") throw new Error("fetch failed: ECONNREFUSED 127.0.0.1:54321");
    if (opciones.falla === "colgado") return new Promise<never>(() => {}); // nunca responde
    if (opciones.falla === "limite") {
      return { data: { session: null }, error: { message: "Request rate limit reached", code: "over_request_rate_limit", status: 429 } };
    }
    return { data: { session: null }, error: { message: "Database error saving new user", code: "unexpected_failure", status: 500 } };
  };

  const cliente: ClienteAuth = {
    auth: {
      async signUp({ email, password }) {
        llamadas.push("signUp");
        if (opciones.falla) return fallar();
        if (cuentas.has(email)) {
          return { data: { session: null }, error: { message: "User already registered", code: "user_already_exists", status: 422 } };
        }
        cuentas.set(email, password);
        sesion = email;
        return { data: { session: { correo: email } }, error: null };
      },
      async signInWithPassword({ email, password }) {
        llamadas.push("signInWithPassword");
        if (opciones.falla) return fallar();
        if (cuentas.get(email) !== password) {
          return { data: { session: null }, error: { message: "Invalid login credentials", code: "invalid_credentials", status: 400 } };
        }
        sesion = email;
        return { data: { session: { correo: email } }, error: null };
      },
      async signOut() {
        llamadas.push("signOut");
        if (opciones.falla === "excepcion") throw new Error("fetch failed");
        if (opciones.falla === "colgado") return new Promise<never>(() => {});
        if (opciones.falla) return { error: { message: "boom", status: 500 } };
        sesion = null;
        return { error: null };
      },
    },
  };

  // Con el servicio colgado, el límite de espera se acorta para que la prueba no tarde.
  const deps: DependenciasAuth = { disponible: true, obtenerCliente: async () => cliente, limiteMs: opciones.falla === "colgado" ? 20 : undefined };
  return { deps, cuentas, llamadas, sesion: () => sesion };
}

const ANA = { correo: "ana@ejemplo.test", contrasena: "obra2026x" };

afterEach(() => vi.restoreAllMocks());

describe("registrar", () => {
  it("crea la cuenta, deja la sesión iniciada y lleva a / (C1)", async () => {
    const falso = crearAuthFalso();
    expect(await registrar(ANA, falso.deps)).toEqual({ ok: true, destino: "/" });
    expect(falso.cuentas.has("ana@ejemplo.test")).toBe(true);
    expect(falso.sesion()).toBe("ana@ejemplo.test");
  });

  it("rechaza un correo mal formado sin llamar al servicio (C5)", async () => {
    const falso = crearAuthFalso();
    const r = await registrar({ correo: "juan@", contrasena: "obra2026x" }, falso.deps);
    expect(r).toMatchObject({ ok: false, errores: { correo: "Escribe un correo válido, por ejemplo nombre@dominio.com" } });
    expect(falso.llamadas).toEqual([]);
    expect(falso.cuentas.size).toBe(0);
  });

  it("rechaza una contraseña débil sin llamar al servicio (C6)", async () => {
    const falso = crearAuthFalso();
    const r = await registrar({ correo: "ana@ejemplo.test", contrasena: "abcdefgh" }, falso.deps);
    expect(r).toMatchObject({ ok: false, errores: { contrasena: REGLA_CONTRASENA } });
    expect(falso.llamadas).toEqual([]);
  });

  it("no crea una segunda cuenta con el mismo correo en otras mayúsculas (C7)", async () => {
    const falso = crearAuthFalso();
    await registrar(ANA, falso.deps);
    await cerrarSesion(falso.deps);
    const r = await registrar({ correo: "Ana@Ejemplo.test", contrasena: "otra2026x" }, falso.deps);
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_CORREO_EN_USO });
    expect(falso.cuentas.size).toBe(1);
    expect(falso.cuentas.get("ana@ejemplo.test")).toBe("obra2026x");
    expect(falso.sesion()).toBeNull();
  });

  it("indica los campos vacíos y no llama al servicio (C8)", async () => {
    const falso = crearAuthFalso();
    const r = await registrar({ correo: "", contrasena: "" }, falso.deps);
    expect(r).toMatchObject({ ok: false, errores: { correo: "Escribe tu correo", contrasena: "Escribe una contraseña" } });
    expect(falso.llamadas).toEqual([]);
  });

  it("trata como vacío un campo que no llega en el formulario (C8)", async () => {
    const falso = crearAuthFalso();
    const r = await registrar({ correo: null, contrasena: undefined }, falso.deps);
    expect(r).toMatchObject({ ok: false, errores: { correo: "Escribe tu correo", contrasena: "Escribe una contraseña" } });
  });

  it.each(["error", "excepcion", "colgado"] as const)("si el servicio falla (%s) muestra un mensaje sin detalle técnico (C11)", async (falla) => {
    const falso = crearAuthFalso({ falla });
    const r = await registrar(ANA, falso.deps);
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO });
    expect(JSON.stringify(r)).not.toMatch(/Database|ECONNREFUSED|54321|respondió/);
    expect(falso.sesion()).toBeNull();
  });

  it("si el servicio limita los intentos, pide esperar en vez de reintentar (C14)", async () => {
    const falso = crearAuthFalso({ falla: "limite" });
    expect(await registrar(ANA, falso.deps)).toMatchObject({ ok: false, mensaje: MENSAJE_DEMASIADOS_INTENTOS });
  });

  it("vuelve a la ruta protegida de origen (C9)", async () => {
    const falso = crearAuthFalso();
    expect(await registrar({ ...ANA, siguiente: "/cuenta" }, falso.deps)).toEqual({ ok: true, destino: "/cuenta" });
  });

  it.each(["https://otro-sitio.test", "//otro-sitio.test"])("ignora el destino externo %s y lleva a / (C10)", async (siguiente) => {
    const falso = crearAuthFalso();
    expect(await registrar({ ...ANA, siguiente }, falso.deps)).toEqual({ ok: true, destino: "/" });
  });

  it("no escribe nada en la consola, ni con éxito ni con error (regla 14)", async () => {
    const espias = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    await registrar(ANA, crearAuthFalso().deps);
    await registrar(ANA, crearAuthFalso({ falla: "excepcion" }).deps);
    await iniciarSesion(ANA, crearAuthFalso({ falla: "error" }).deps);
    for (const espia of espias) expect(espia).not.toHaveBeenCalled();
  });

  it("si el servicio no devuelve sesión, no da el registro por bueno (C11)", async () => {
    const falso = crearAuthFalso();
    const cliente = await falso.deps.obtenerCliente();
    cliente.auth.signUp = async () => ({ data: { session: null }, error: null });
    expect(await registrar(ANA, falso.deps)).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO });
  });

  it("devuelve el correo para rellenar el formulario, nunca la contraseña (regla 14)", async () => {
    const falso = crearAuthFalso();
    const r = await registrar({ correo: "ana@ejemplo.test", contrasena: "abc12" }, falso.deps);
    expect(r).toMatchObject({ ok: false, correo: "ana@ejemplo.test" });
    expect(JSON.stringify(r)).not.toContain("abc12");
  });

  it("sin autenticación disponible avisa que necesita Supabase y no crea el cliente (C12)", async () => {
    let creado = false;
    const deps: DependenciasAuth = {
      disponible: false,
      obtenerCliente: async () => {
        creado = true;
        throw new Error("no debería crearse");
      },
    };
    expect(await registrar(ANA, deps)).toMatchObject({ ok: false, mensaje: MENSAJE_SIN_SUPABASE });
    expect(creado).toBe(false);
  });
});

describe("iniciarSesion", () => {
  it("con las credenciales correctas deja la sesión iniciada y lleva a / (C2)", async () => {
    const falso = crearAuthFalso();
    await registrar(ANA, falso.deps);
    await cerrarSesion(falso.deps);
    expect(await iniciarSesion(ANA, falso.deps)).toEqual({ ok: true, destino: "/" });
    expect(falso.sesion()).toBe("ana@ejemplo.test");
  });

  it("vuelve a la ruta protegida de origen (C9)", async () => {
    const falso = crearAuthFalso();
    await registrar(ANA, falso.deps);
    expect(await iniciarSesion({ ...ANA, siguiente: "/cuenta" }, falso.deps)).toEqual({ ok: true, destino: "/cuenta" });
  });

  it.each(["https://otro-sitio.test", "//otro-sitio.test"])("ignora el destino externo %s y lleva a / (C10)", async (siguiente) => {
    const falso = crearAuthFalso();
    await registrar(ANA, falso.deps);
    expect(await iniciarSesion({ ...ANA, siguiente }, falso.deps)).toEqual({ ok: true, destino: "/" });
  });

  it("da el mismo mensaje con contraseña incorrecta y con correo sin cuenta (C4)", async () => {
    const falso = crearAuthFalso();
    await registrar(ANA, falso.deps);
    await cerrarSesion(falso.deps);
    const malaClave = await iniciarSesion({ correo: ANA.correo, contrasena: "incorrecta1" }, falso.deps);
    const sinCuenta = await iniciarSesion({ correo: "nadie@ejemplo.test", contrasena: "obra2026x" }, falso.deps);
    expect(malaClave).toMatchObject({ ok: false, mensaje: MENSAJE_CREDENCIALES });
    expect(sinCuenta).toMatchObject({ ok: false, mensaje: MENSAJE_CREDENCIALES });
    expect({ ...malaClave, correo: "" }).toEqual({ ...sinCuenta, correo: "" });
    expect(falso.sesion()).toBeNull();
  });

  it("indica los campos vacíos y no llama al servicio (C8)", async () => {
    const falso = crearAuthFalso();
    const r = await iniciarSesion({ correo: "", contrasena: "" }, falso.deps);
    expect(r).toMatchObject({ ok: false, errores: { correo: "Escribe tu correo", contrasena: "Escribe tu contraseña" } });
    expect(falso.llamadas).toEqual([]);
  });

  it.each(["error", "excepcion", "colgado"] as const)("si el servicio falla (%s) muestra un mensaje sin detalle técnico (C11)", async (falla) => {
    const falso = crearAuthFalso({ falla });
    const r = await iniciarSesion(ANA, falso.deps);
    expect(r).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO });
    expect(JSON.stringify(r)).not.toMatch(/Database|ECONNREFUSED|54321|respondió/);
  });

  it("si el servicio limita los intentos, pide esperar en vez de reintentar (C14)", async () => {
    const falso = crearAuthFalso({ falla: "limite" });
    expect(await iniciarSesion(ANA, falso.deps)).toMatchObject({ ok: false, mensaje: MENSAJE_DEMASIADOS_INTENTOS });
  });

  it("sin autenticación disponible avisa que necesita Supabase (C12)", async () => {
    const deps: DependenciasAuth = { disponible: false, obtenerCliente: async () => Promise.reject(new Error("no debería crearse")) };
    expect(await iniciarSesion(ANA, deps)).toMatchObject({ ok: false, mensaje: MENSAJE_SIN_SUPABASE });
  });
});

describe("cerrarSesion", () => {
  it("borra la sesión y lleva a / (C3)", async () => {
    const falso = crearAuthFalso();
    await registrar(ANA, falso.deps);
    expect(await cerrarSesion(falso.deps)).toEqual({ ok: true, destino: "/" });
    expect(falso.sesion()).toBeNull();
  });

  it.each(["error", "excepcion", "colgado"] as const)("si el servicio falla (%s) lo informa y no da el cierre por hecho (C13)", async (falla) => {
    const falso = crearAuthFalso({ falla });
    expect(await cerrarSesion(falso.deps)).toMatchObject({ ok: false, mensaje: MENSAJE_FALLO });
  });
});
