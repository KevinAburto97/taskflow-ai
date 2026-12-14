import { gestionaEquipo } from "@/lib/tiendas/equipo";
import type { MotivoEquipo, RepositorioEquipo, RepositorioTiendas } from "@/lib/tiendas/tipos";
import type { AlmacenMemoria, TiendaMemoria } from "./memoria";

/**
 * Repositorio de tiendas y de su equipo en el modo demostración (specs H-02 y H-03), para una
 * persona concreta. `usuarioId` es la persona con sesión, o null si es un visitante. Aquí se aplican
 * el aislamiento y los permisos que con Supabase dará RLS: nadie obtiene ni cambia datos privados de
 * una tienda que no le corresponde.
 */
export function crearRepositorioMemoria(almacen: AlmacenMemoria, usuarioId: string | null): RepositorioTiendas & RepositorioEquipo {
  /** La tienda, si la persona con sesión gestiona su equipo; si no, el motivo. */
  function tiendaQueGestiona(slug: string): { tienda: TiendaMemoria } | { motivo: MotivoEquipo } {
    if (!usuarioId) return { motivo: "sin_sesion" };
    const tienda = almacen.tiendaPorSlug(slug);
    const rol = tienda ? almacen.rolEn(tienda.id, usuarioId) : null;
    // La tienda que no existe y la que no gestiona responden igual.
    if (!tienda || !rol || !gestionaEquipo(rol)) return { motivo: "sin_permiso" };
    return { tienda };
  }

  /** Comprueba que se puede cambiar o quitar a esa persona: es miembro y no es la dueña. */
  function miembroModificable(tiendaId: string, objetivoId: string): MotivoEquipo | null {
    const rol = almacen.rolEn(tiendaId, objetivoId);
    if (!rol) return "no_es_miembro";
    if (rol === "duena") return "es_duena";
    return null;
  }

  return {
    // ---------- Tiendas (H-02) ----------
    async crear({ nombre, slug }) {
      if (!usuarioId) return { ok: false, motivo: "sin_sesion" };
      const tienda = almacen.crearTienda(usuarioId, nombre, slug);
      if (!tienda) return { ok: false, motivo: "slug_en_uso" };
      return { ok: true, tienda: { nombre: tienda.nombre, slug: tienda.slug } };
    },
    async misTiendas() {
      return usuarioId ? almacen.tiendasDe(usuarioId) : [];
    },
    async publicaPorSlug(slug) {
      const tienda = almacen.tiendaPorSlug(slug);
      // Solo los datos públicos: el id interno no sale de aquí.
      return tienda ? { nombre: tienda.nombre, slug: tienda.slug } : null;
    },
    async miTiendaPorSlug(slug) {
      if (!usuarioId) return null;
      return almacen.tiendasDe(usuarioId).find((t) => t.slug === slug) ?? null;
    },

    // ---------- Equipo (H-03) ----------
    async miembros(slug) {
      const gestion = tiendaQueGestiona(slug);
      if ("motivo" in gestion) return null;
      const todos = almacen.miembrosDe(gestion.tienda.id);
      // La dueña primero; el resto, en el orden en que se unieron.
      return [...todos.filter((m) => m.rol === "duena"), ...todos.filter((m) => m.rol !== "duena")];
    },
    async agregarMiembro(slug, correo, rol) {
      const gestion = tiendaQueGestiona(slug);
      if ("motivo" in gestion) return { ok: false, motivo: gestion.motivo };
      const persona = almacen.usuarioPorCorreo(correo);
      if (!persona) return { ok: false, motivo: "no_registrada" };
      if (almacen.rolEn(gestion.tienda.id, persona.id)) return { ok: false, motivo: "ya_es_miembro" };
      almacen.agregarMiembro(gestion.tienda.id, persona.id, rol);
      return { ok: true };
    },
    async cambiarRol(slug, objetivoId, rol) {
      const gestion = tiendaQueGestiona(slug);
      if ("motivo" in gestion) return { ok: false, motivo: gestion.motivo };
      const motivo = miembroModificable(gestion.tienda.id, objetivoId);
      if (motivo) return { ok: false, motivo };
      almacen.agregarMiembro(gestion.tienda.id, objetivoId, rol);
      return { ok: true };
    },
    async quitarMiembro(slug, objetivoId) {
      const gestion = tiendaQueGestiona(slug);
      if ("motivo" in gestion) return { ok: false, motivo: gestion.motivo };
      const motivo = miembroModificable(gestion.tienda.id, objetivoId);
      if (motivo) return { ok: false, motivo };
      almacen.quitarMiembro(gestion.tienda.id, objetivoId);
      return { ok: true };
    },
  };
}
