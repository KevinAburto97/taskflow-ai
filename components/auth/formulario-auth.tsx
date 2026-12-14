"use client";

import { useActionState } from "react";
import type { EstadoFormulario } from "@/app/(auth)/acciones";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";

interface Props {
  accion: (previo: EstadoFormulario, formulario: FormData) => Promise<EstadoFormulario>;
  textoBoton: string;
  /** "new-password" en el registro, "current-password" al iniciar sesión. */
  autocompletarContrasena: "new-password" | "current-password";
  ayudaContrasena?: string;
  siguiente?: string;
  /** Si llega, el formulario no se puede enviar y se muestra este aviso (modo memoria). */
  avisoDeshabilitado?: string;
}

/** Formulario de correo y contraseña que comparten el registro y el inicio de sesión (spec H-01). */
export function FormularioAuth({ accion, textoBoton, autocompletarContrasena, ayudaContrasena, siguiente, avisoDeshabilitado }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  const deshabilitado = Boolean(avisoDeshabilitado);
  const mensaje = avisoDeshabilitado ?? estado?.mensaje;

  return (
    <form action={enviar} noValidate className="grid gap-4">
      {mensaje ? (
        <p role="alert" className="rounded-tarjeta border border-peligro px-3 py-2 text-sm text-peligro">
          {mensaje}
        </p>
      ) : null}
      {siguiente ? <input type="hidden" name="siguiente" value={siguiente} /> : null}
      <Campo
        id="correo"
        name="correo"
        type="email"
        etiqueta="Correo"
        autoComplete="email"
        defaultValue={estado?.correo ?? ""}
        error={estado?.errores?.correo}
        disabled={deshabilitado}
      />
      <Campo
        id="contrasena"
        name="contrasena"
        type="password"
        etiqueta="Contraseña"
        autoComplete={autocompletarContrasena}
        // La ayuda y el error dicen lo mismo: con error, se muestra solo el error.
        ayuda={estado?.errores?.contrasena ? undefined : ayudaContrasena}
        error={estado?.errores?.contrasena}
        disabled={deshabilitado}
      />
      <Boton type="submit" disabled={deshabilitado || enviando}>
        {enviando ? "Enviando…" : textoBoton}
      </Boton>
    </form>
  );
}
