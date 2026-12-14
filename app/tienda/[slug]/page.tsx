import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { repositorioTiendas } from "@/lib/tiendas/repositorio";
import { rutaDePanel } from "@/lib/tiendas/servicio";
import { entraAlPanel } from "@/lib/tiendas/tipos";

export const metadata: Metadata = { title: "Tienda" };

// Página pública de la tienda (spec H-02, regla 12): cualquiera la ve, con o sin sesión.
// Por ahora solo muestra el nombre; el catálogo llega con H-05.
export default async function TiendaPublica({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const repositorio = await repositorioTiendas();
  const tienda = repositorio ? await repositorio.publicaPorSlug(slug) : null;
  if (!repositorio || !tienda) notFound();

  // El enlace al panel solo aparece para quien puede entrar; si la consulta falla, no se muestra.
  const mia = await repositorio.miTiendaPorSlug(slug).catch(() => null);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-bold">{tienda.nombre}</h1>
      <p className="mt-2 text-sm text-texto-suave">Pronto verás aquí el catálogo de la tienda.</p>
      {mia && entraAlPanel(mia.rol) ? (
        <p className="mt-6">
          <Link href={rutaDePanel(tienda.slug)} className="text-sm font-semibold text-acento underline">
            Ir al panel
          </Link>
        </p>
      ) : null}
    </main>
  );
}
