import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accionCerrarSesion } from "@/app/(auth)/acciones";
import { Boton } from "@/components/ui/boton";
import { Tarjeta } from "@/components/ui/tarjeta";
import { rutaDeLogin } from "@/lib/auth/rutas";
import { MENSAJE_FALLO } from "@/lib/auth/servicio";
import { usuarioActual } from "@/lib/auth/sesion";

export const metadata: Metadata = { title: "Mi cuenta" };

// Página protegida mínima (spec H-01). proxy.ts ya exige sesión; aquí se vuelve a comprobar
// en el servidor para no depender de una sola barrera.
export default async function Cuenta({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const usuario = await usuarioActual();
  if (!usuario) redirect(rutaDeLogin("/cuenta"));

  const { error } = await searchParams;

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Mi cuenta</h1>
      <Tarjeta className="mt-6 grid gap-4">
        {error ? (
          <p role="alert" className="text-sm text-peligro">
            {MENSAJE_FALLO}
          </p>
        ) : null}
        <p className="text-sm">
          Sesión iniciada como <span className="font-semibold">{usuario.correo}</span>
        </p>
        <form action={accionCerrarSesion}>
          <Boton type="submit" variante="secundario">
            Cerrar sesión
          </Boton>
        </form>
      </Tarjeta>
    </main>
  );
}
