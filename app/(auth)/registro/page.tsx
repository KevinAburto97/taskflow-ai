import type { Metadata } from "next";
import Link from "next/link";
import { accionRegistrar } from "@/app/(auth)/acciones";
import { FormularioAuth } from "@/components/auth/formulario-auth";
import { Tarjeta } from "@/components/ui/tarjeta";
import { REGLA_CONTRASENA } from "@/lib/auth/esquemas";
import { destinoSeguro } from "@/lib/auth/rutas";
import { MENSAJE_SIN_SUPABASE } from "@/lib/auth/servicio";
import { modoActual } from "@/lib/auth/sesion";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function Registro({ searchParams }: { searchParams: Promise<{ siguiente?: string | string[] }> }) {
  const { siguiente } = await searchParams;
  const destino = destinoSeguro(typeof siguiente === "string" ? siguiente : null);
  const modo = modoActual();
  const sinSupabase = modo === "ninguno";
  const enlaceLogin = destino === "/" ? "/login" : `/login?siguiente=${encodeURIComponent(destino)}`;

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Crear cuenta</h1>
      {modo === "demo" ? (
        <p className="mt-4 rounded-tarjeta border border-borde bg-superficie px-3 py-2 text-sm text-texto-suave">
          Modo demostración, sin Supabase: la cuenta que crees se borra al reiniciar el servidor.
        </p>
      ) : null}
      <Tarjeta className="mt-6">
        <FormularioAuth
          accion={accionRegistrar}
          textoBoton="Crear cuenta"
          autocompletarContrasena="new-password"
          ayudaContrasena={REGLA_CONTRASENA}
          siguiente={destino === "/" ? undefined : destino}
          avisoDeshabilitado={sinSupabase ? MENSAJE_SIN_SUPABASE : undefined}
        />
      </Tarjeta>
      <p className="mt-4 text-sm text-texto-suave">
        ¿Ya tienes una cuenta?{" "}
        <Link href={enlaceLogin} className="font-semibold text-acento underline">
          Inicia sesión
        </Link>
      </p>
    </main>
  );
}
