import type { Metadata } from "next";
import Link from "next/link";
import { accionIniciarSesion } from "@/app/(auth)/acciones";
import { FormularioAuth } from "@/components/auth/formulario-auth";
import { Tarjeta } from "@/components/ui/tarjeta";
import { destinoSeguro } from "@/lib/auth/rutas";
import { MENSAJE_SIN_SUPABASE } from "@/lib/auth/servicio";
import { modoActual } from "@/lib/auth/sesion";
import { CONTRASENA_DEMO, USUARIOS_DEMO } from "@/lib/repositorio/datos-demo";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function Login({ searchParams }: { searchParams: Promise<{ siguiente?: string | string[] }> }) {
  const { siguiente } = await searchParams;
  const destino = destinoSeguro(typeof siguiente === "string" ? siguiente : null);
  const modo = modoActual();
  const sinSupabase = modo === "ninguno";
  const enlaceRegistro = destino === "/" ? "/registro" : `/registro?siguiente=${encodeURIComponent(destino)}`;

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Iniciar sesión</h1>
      {modo === "demo" ? (
        <p className="mt-4 rounded-tarjeta border border-borde bg-superficie px-3 py-2 text-sm text-texto-suave">
          Modo demostración, sin Supabase. Cuentas de ejemplo: {USUARIOS_DEMO.map((u) => u.correo).join(" y ")}, con la contraseña{" "}
          <code className="font-semibold text-texto">{CONTRASENA_DEMO}</code>. Las cuentas nuevas se borran al reiniciar el servidor.
        </p>
      ) : null}
      <Tarjeta className="mt-6">
        <FormularioAuth
          accion={accionIniciarSesion}
          textoBoton="Iniciar sesión"
          autocompletarContrasena="current-password"
          siguiente={destino === "/" ? undefined : destino}
          avisoDeshabilitado={sinSupabase ? MENSAJE_SIN_SUPABASE : undefined}
        />
      </Tarjeta>
      <p className="mt-4 text-sm text-texto-suave">
        ¿No tienes una cuenta?{" "}
        <Link href={enlaceRegistro} className="font-semibold text-acento underline">
          Crea una
        </Link>
      </p>
    </main>
  );
}
