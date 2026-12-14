import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accionCrearTienda } from "@/app/tienda/acciones";
import { FormularioTienda } from "@/components/tiendas/formulario-tienda";
import { Tarjeta } from "@/components/ui/tarjeta";
import { rutaDeLogin } from "@/lib/auth/rutas";
import { usuarioActual } from "@/lib/auth/sesion";
import { repositorioTiendas } from "@/lib/tiendas/repositorio";
import { MENSAJE_SIN_BASE, rutaDePanel } from "@/lib/tiendas/servicio";

export const metadata: Metadata = { title: "Crear mi tienda" };

// Ruta privada (spec H-02). proxy.ts ya exige sesión; aquí se vuelve a comprobar en el servidor.
export default async function TiendaNueva() {
  if (!(await usuarioActual())) redirect(rutaDeLogin("/tienda/nueva"));

  const repositorio = await repositorioTiendas();
  // Regla 9: quien ya es dueña de una tienda va a su panel. Si la consulta falla, se muestra el
  // formulario igual: la acción vuelve a comprobarlo antes de crear.
  const propia = repositorio
    ? await repositorio
        .misTiendas()
        .then((mias) => mias.find((t) => t.rol === "duena"))
        .catch(() => undefined)
    : undefined;
  if (propia) redirect(rutaDePanel(propia.slug));

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Crear mi tienda</h1>
      <p className="mt-2 text-sm text-texto-suave">Quedarás como dueña de la tienda. Sus datos no se mezclan con los de otras tiendas.</p>
      <Tarjeta className="mt-6">
        <FormularioTienda accion={accionCrearTienda} avisoDeshabilitado={repositorio ? undefined : MENSAJE_SIN_BASE} />
      </Tarjeta>
    </main>
  );
}
