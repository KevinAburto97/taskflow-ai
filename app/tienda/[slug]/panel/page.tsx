import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Tarjeta } from "@/components/ui/tarjeta";
import { rutaDeLogin } from "@/lib/auth/rutas";
import { usuarioActual } from "@/lib/auth/sesion";
import { repositorioTiendas } from "@/lib/tiendas/repositorio";
import { rutaDePanel, rutaPublica } from "@/lib/tiendas/servicio";
import { gestionaEquipo } from "@/lib/tiendas/equipo";
import { NOMBRE_DEL_ROL, entraAlPanel } from "@/lib/tiendas/tipos";

export const metadata: Metadata = { title: "Panel de la tienda" };

// Panel de la tienda (spec H-02, reglas 11 y 13): solo dueña, admin y vendedor.
// proxy.ts ya exige sesión; aquí se comprueban la sesión y el rol en el servidor.
export default async function PanelDeTienda({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await usuarioActual())) redirect(rutaDeLogin(rutaDePanel(slug)));

  const repositorio = await repositorioTiendas();
  const tienda = repositorio ? await repositorio.miTiendaPorSlug(slug) : null;
  // La misma respuesta si la tienda no existe, si la persona no es miembro o si es cliente:
  // no se revela quién administra qué.
  if (!tienda || !entraAlPanel(tienda.rol)) notFound();

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <p className="text-sm text-texto-suave">Panel de la tienda</p>
      <h1 className="text-3xl font-bold">{tienda.nombre}</h1>
      <Tarjeta className="mt-6 grid gap-3 text-sm">
        <p>
          Tu rol: <span className="font-semibold">{NOMBRE_DEL_ROL[tienda.rol]}</span>
        </p>
        <p>
          Dirección pública:{" "}
          <Link href={rutaPublica(tienda.slug)} className="font-semibold text-acento underline">
            {rutaPublica(tienda.slug)}
          </Link>
        </p>
        {gestionaEquipo(tienda.rol) ? (
          <p>
            <Link href={`${rutaDePanel(tienda.slug)}/equipo`} className="font-semibold text-acento underline">
              Equipo
            </Link>
          </p>
        ) : null}
      </Tarjeta>
    </main>
  );
}
