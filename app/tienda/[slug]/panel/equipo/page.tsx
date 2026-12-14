import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormularioMiembro } from "@/components/tiendas/formulario-miembro";
import { Boton } from "@/components/ui/boton";
import { Tarjeta } from "@/components/ui/tarjeta";
import { rutaDeLogin } from "@/lib/auth/rutas";
import { usuarioActual } from "@/lib/auth/sesion";
import { mensajeDeAviso } from "@/lib/tiendas/avisos-equipo";
import { ROLES_ASIGNABLES } from "@/lib/tiendas/equipo";
import { repositorioTiendas } from "@/lib/tiendas/repositorio";
import { rutaDePanel } from "@/lib/tiendas/servicio";
import { NOMBRE_DEL_ROL } from "@/lib/tiendas/tipos";
import { accionAgregarMiembro, accionCambiarRol, accionQuitarMiembro } from "./acciones";

export const metadata: Metadata = { title: "Equipo de la tienda" };

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ aviso?: string | string[] }>;
}

// Equipo de la tienda (spec H-03): solo dueña y admin. proxy.ts ya exige sesión por estar en la
// zona de panel; aquí se comprueban la sesión y el permiso en el servidor.
export default async function EquipoDeTienda({ params, searchParams }: Props) {
  const { slug } = await params;
  const ruta = `${rutaDePanel(slug)}/equipo`;
  if (!(await usuarioActual())) redirect(rutaDeLogin(ruta));

  const repositorio = await repositorioTiendas();
  // null si la tienda no existe o si la persona no gestiona su equipo: la misma respuesta en ambos casos.
  const miembros = repositorio ? await repositorio.miembros(slug) : null;
  if (!miembros) notFound();

  const { aviso } = await searchParams;
  const mensaje = mensajeDeAviso(aviso);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <p className="text-sm">
        <Link href={rutaDePanel(slug)} className="text-acento underline">
          Volver al panel
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-bold">Equipo</h1>

      {mensaje ? (
        <p role="alert" className="mt-4 rounded-tarjeta border border-peligro px-3 py-2 text-sm text-peligro">
          {mensaje}
        </p>
      ) : null}

      <Tarjeta className="mt-6">
        <ul aria-label="Miembros del equipo" className="grid gap-3">
          {miembros.map((miembro) => (
            <li key={miembro.usuarioId} className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-semibold">{miembro.correo}</span>
              {miembro.rol === "duena" ? (
                // La dueña no se puede quitar ni cambiar de rol (regla 11): su fila no tiene controles.
                <span>{NOMBRE_DEL_ROL.duena}</span>
              ) : (
                <span className="flex flex-wrap items-center gap-2">
                  <form action={accionCambiarRol} className="flex items-center gap-2">
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="usuarioId" value={miembro.usuarioId} />
                    <select
                      name="rol"
                      aria-label={`Rol de ${miembro.correo}`}
                      defaultValue={miembro.rol}
                      className="rounded-tarjeta border border-borde bg-superficie px-2 py-1 text-sm"
                    >
                      {ROLES_ASIGNABLES.map((rol) => (
                        <option key={rol} value={rol}>
                          {NOMBRE_DEL_ROL[rol]}
                        </option>
                      ))}
                    </select>
                    <Boton type="submit" variante="secundario" aria-label={`Cambiar el rol de ${miembro.correo}`}>
                      Cambiar rol
                    </Boton>
                  </form>
                  <form action={accionQuitarMiembro}>
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="usuarioId" value={miembro.usuarioId} />
                    <Boton type="submit" variante="peligro" aria-label={`Quitar a ${miembro.correo}`}>
                      Quitar
                    </Boton>
                  </form>
                </span>
              )}
            </li>
          ))}
        </ul>
      </Tarjeta>

      <h2 className="mt-8 text-xl font-bold">Agregar a una persona</h2>
      <Tarjeta className="mt-4">
        <FormularioMiembro accion={accionAgregarMiembro} slug={slug} />
      </Tarjeta>
    </main>
  );
}
