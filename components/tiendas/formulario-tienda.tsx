"use client";

import { useActionState, useState } from "react";
import type { EstadoTienda } from "@/app/tienda/acciones";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { convertirSlug } from "@/lib/tiendas/esquemas";

interface Props {
  accion: (previo: EstadoTienda, formulario: FormData) => Promise<EstadoTienda>;
  /** Si llega, el formulario no se puede enviar y se muestra este aviso (spec H-02, limitación temporal). */
  avisoDeshabilitado?: string;
}

/** Formulario de crear tienda (spec H-02). */
export function FormularioTienda({ accion, avisoDeshabilitado }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  const [slugEscrito, setSlugEscrito] = useState("");
  const deshabilitado = Boolean(avisoDeshabilitado);
  const mensaje = avisoDeshabilitado ?? estado?.mensaje;
  const vistaPrevia = convertirSlug(slugEscrito);

  return (
    <form action={enviar} noValidate className="grid gap-4">
      {mensaje ? (
        <p role="alert" className="rounded-tarjeta border border-peligro px-3 py-2 text-sm text-peligro">
          {mensaje}
        </p>
      ) : null}
      <Campo
        id="nombre"
        name="nombre"
        etiqueta="Nombre de la tienda"
        autoComplete="organization"
        defaultValue={estado?.valores?.nombre ?? ""}
        error={estado?.errores?.nombre}
        disabled={deshabilitado}
      />
      <Campo
        id="slug"
        name="slug"
        etiqueta="Identificador"
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        defaultValue={estado?.valores?.slug ?? ""}
        onChange={(evento) => setSlugEscrito(evento.target.value)}
        // La dirección que resultará, ya convertida (regla 8).
        ayuda={
          vistaPrevia
            ? `Tu tienda quedará en /tienda/${vistaPrevia}`
            : "Es la dirección de tu tienda. Puedes escribirlo con espacios o mayúsculas: lo convertimos."
        }
        error={estado?.errores?.slug}
        disabled={deshabilitado}
      />
      <Boton type="submit" disabled={deshabilitado || enviando}>
        {enviando ? "Creando…" : "Crear tienda"}
      </Boton>
    </form>
  );
}
