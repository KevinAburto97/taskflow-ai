"use server";

import { redirect } from "next/navigation";
import {
  MENSAJE_FALLO,
  cerrarSesion,
  iniciarSesion,
  registrar,
  type DependenciasAuth,
  type EntradaAuth,
  type ResultadoAuth,
} from "@/lib/auth/servicio";
import { clienteAuth, modoActual } from "@/lib/auth/sesion";

// Acciones de servidor de la spec H-01. Son delgadas a propósito: la lógica y sus pruebas
// están en lib/auth/servicio.ts. Aquí solo se crea el cliente y se redirige.

export type EstadoFormulario = Extract<ResultadoAuth, { ok: false }> | null;

// Si la configuración del entorno es inválida, leerEnv lanza: se responde con el mensaje de fallo, no con un error 500.
function dependencias(): DependenciasAuth | null {
  try {
    return { disponible: modoActual() !== "ninguno", obtenerCliente: clienteAuth };
  } catch {
    return null;
  }
}

function leerFormulario(formulario: FormData): EntradaAuth {
  const siguiente = formulario.get("siguiente");
  return {
    correo: formulario.get("correo"),
    contrasena: formulario.get("contrasena"),
    siguiente: typeof siguiente === "string" ? siguiente : null,
  };
}

export async function accionRegistrar(_previo: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const deps = dependencias();
  if (!deps) return { ok: false, mensaje: MENSAJE_FALLO };
  const resultado = await registrar(leerFormulario(formulario), deps);
  if (resultado.ok) redirect(resultado.destino);
  return resultado;
}

export async function accionIniciarSesion(_previo: EstadoFormulario, formulario: FormData): Promise<EstadoFormulario> {
  const deps = dependencias();
  if (!deps) return { ok: false, mensaje: MENSAJE_FALLO };
  const resultado = await iniciarSesion(leerFormulario(formulario), deps);
  if (resultado.ok) redirect(resultado.destino);
  return resultado;
}

export async function accionCerrarSesion(): Promise<void> {
  const deps = dependencias();
  const resultado = deps ? await cerrarSesion(deps) : null;
  // Si el cierre falla, la persona sigue en su cuenta y ve el aviso (C13).
  redirect(resultado?.ok ? resultado.destino : "/cuenta?error=cierre");
}
