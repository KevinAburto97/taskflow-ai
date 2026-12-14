import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import type { Miembro, Rol, TiendaConRol } from "@/lib/tiendas/tipos";
import { TIENDAS_DEMO, USUARIOS_DEMO, type TiendaDemo, type UsuarioDemo } from "./datos-demo";

// Almacén en memoria del modo demostración: usuarios, sesiones, tiendas y membresías viven en el
// proceso del servidor y se pierden al reiniciarlo. No es una base de datos y no tiene RLS: el
// aislamiento entre tiendas lo aplica lib/repositorio/tiendas-memoria.ts.

export interface UsuarioMemoria {
  id: string;
  correo: string;
}

export interface TiendaMemoria {
  id: string;
  nombre: string;
  slug: string;
}

interface UsuarioGuardado extends UsuarioMemoria {
  sal: string;
  hash: string;
}

const calcularHash = (contrasena: string, sal: string) => scryptSync(contrasena, sal, 32).toString("hex");

export class AlmacenMemoria {
  private usuarios = new Map<string, UsuarioGuardado>(); // por correo
  private sesiones = new Map<string, string>(); // identificador de sesión → id de usuario

  private tiendas = new Map<string, TiendaMemoria>(); // por identificador (slug)
  private miembros: { tiendaId: string; usuarioId: string; rol: Rol }[] = [];

  constructor(semilla: readonly UsuarioDemo[] = [], tiendas: readonly TiendaDemo[] = []) {
    for (const u of semilla) this.guardar(u.id, u.correo, u.contrasena);
    for (const t of tiendas) {
      this.tiendas.set(t.slug, { id: t.id, nombre: t.nombre, slug: t.slug });
      for (const m of t.miembros) this.miembros.push({ tiendaId: t.id, usuarioId: m.usuarioId, rol: m.rol });
    }
  }

  private guardar(id: string, correo: string, contrasena: string): UsuarioMemoria {
    // La contraseña nunca se guarda en claro, tampoco en la demostración.
    const sal = randomBytes(16).toString("hex");
    this.usuarios.set(correo, { id, correo, sal, hash: calcularHash(contrasena, sal) });
    return { id, correo };
  }

  /** Crea la cuenta. Devuelve null si el correo ya tiene una. */
  crearUsuario(correo: string, contrasena: string): UsuarioMemoria | null {
    if (this.usuarios.has(correo)) return null;
    return this.guardar(randomUUID(), correo, contrasena);
  }

  /** Devuelve el usuario si el correo existe y la contraseña coincide; si no, null. */
  verificar(correo: string, contrasena: string): UsuarioMemoria | null {
    const usuario = this.usuarios.get(correo);
    if (!usuario) return null;
    const esperado = Buffer.from(usuario.hash, "hex");
    const recibido = Buffer.from(calcularHash(contrasena, usuario.sal), "hex");
    return timingSafeEqual(esperado, recibido) ? { id: usuario.id, correo: usuario.correo } : null;
  }

  /** Abre una sesión y devuelve su identificador aleatorio (el valor de la cookie). */
  abrirSesion(usuarioId: string): string {
    const sesion = randomBytes(32).toString("hex");
    this.sesiones.set(sesion, usuarioId);
    return sesion;
  }

  usuarioDeSesion(sesion: string | undefined): UsuarioMemoria | null {
    if (!sesion) return null;
    const usuarioId = this.sesiones.get(sesion);
    if (!usuarioId) return null;
    for (const u of this.usuarios.values()) if (u.id === usuarioId) return { id: u.id, correo: u.correo };
    return null;
  }

  cerrarSesion(sesion: string | undefined): void {
    if (sesion) this.sesiones.delete(sesion);
  }

  /** Crea la tienda y la membresía de dueña juntas. Devuelve null si el identificador ya está en uso. */
  crearTienda(usuarioId: string, nombre: string, slug: string): TiendaMemoria | null {
    if (this.tiendas.has(slug)) return null;
    const tienda = { id: randomUUID(), nombre, slug };
    this.tiendas.set(slug, tienda);
    this.miembros.push({ tiendaId: tienda.id, usuarioId, rol: "duena" });
    return tienda;
  }

  tiendaPorSlug(slug: string): TiendaMemoria | null {
    return this.tiendas.get(slug) ?? null;
  }

  /** Las tiendas de las que la persona es miembro, con su rol, en el orden en que se unió. */
  tiendasDe(usuarioId: string): TiendaConRol[] {
    const resultado: TiendaConRol[] = [];
    for (const m of this.miembros) {
      if (m.usuarioId !== usuarioId) continue;
      for (const t of this.tiendas.values()) if (t.id === m.tiendaId) resultado.push({ ...t, rol: m.rol });
    }
    return resultado;
  }

  /** La cuenta con ese correo, o null. El correo llega ya normalizado. */
  usuarioPorCorreo(correo: string): UsuarioMemoria | null {
    const usuario = this.usuarios.get(correo);
    return usuario ? { id: usuario.id, correo: usuario.correo } : null;
  }

  /** El rol de la persona en la tienda, o null si no es miembro. */
  rolEn(tiendaId: string, usuarioId: string): Rol | null {
    return this.miembros.find((m) => m.tiendaId === tiendaId && m.usuarioId === usuarioId)?.rol ?? null;
  }

  /** Los miembros de una tienda con su correo, en el orden en que se unieron. */
  miembrosDe(tiendaId: string): Miembro[] {
    const correos = new Map([...this.usuarios.values()].map((u) => [u.id, u.correo]));
    return this.miembros
      .filter((m) => m.tiendaId === tiendaId)
      .map((m) => ({ usuarioId: m.usuarioId, correo: correos.get(m.usuarioId) ?? "", rol: m.rol }));
  }

  /** Saca a la persona de la tienda. Su cuenta no se toca. */
  quitarMiembro(tiendaId: string, usuarioId: string): void {
    this.miembros = this.miembros.filter((m) => !(m.tiendaId === tiendaId && m.usuarioId === usuarioId));
  }

  /** Agrega a una persona a una tienda o le cambia el rol. No comprueba permisos: eso lo hace el repositorio. */
  agregarMiembro(tiendaId: string, usuarioId: string, rol: Rol): void {
    const existente = this.miembros.find((m) => m.tiendaId === tiendaId && m.usuarioId === usuarioId);
    if (existente) existente.rol = rol;
    else this.miembros.push({ tiendaId, usuarioId, rol });
  }

  /** Solo para pruebas: lo que hay guardado, para comprobar que no hay contraseñas en claro. */
  volcarParaPruebas() {
    return { usuarios: [...this.usuarios.values()], sesiones: [...this.sesiones.entries()] };
  }
}

// Un solo almacén por proceso. Se cuelga de globalThis para que sobreviva a la recarga en caliente de `npm run dev`.
// El nombre lleva versión: si la forma del almacén cambia, un servidor ya abierto crea uno nuevo
// en lugar de seguir usando el anterior, que no tendría los datos ni los métodos nuevos.
const global = globalThis as typeof globalThis & { __taskflowAlmacenDemoV3?: AlmacenMemoria };

export function almacenDemo(): AlmacenMemoria {
  global.__taskflowAlmacenDemoV3 ??= new AlmacenMemoria(USUARIOS_DEMO, TIENDAS_DEMO);
  return global.__taskflowAlmacenDemoV3;
}
