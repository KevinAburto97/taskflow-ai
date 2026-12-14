"use client";

import { useActionState } from "react";
import type { EstadoEquipo } from "@/app/tienda/[slug]/panel/equipo/acciones";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Selector } from "@/components/ui/selector";
import { ROLES_ASIGNABLES, type RolAsignable } from "@/lib/tiendas/equipo";
import { NOMBRE_DEL_ROL } from "@/lib/tiendas/tipos";

interface Props {
  accion: (previo: EstadoEquipo, formulario: FormData) => Promise<EstadoEquipo>;
  slug: string;
}

const OPCIONES = ROLES_ASIGNABLES.map((rol) => ({ valor: rol, texto: NOMBRE_DEL_ROL[rol] }));
const esAsignable = (valor: string | undefined): valor is RolAsignable => ROLES_ASIGNABLES.some((rol) => rol === valor);

/** Formulario para agregar a una persona al equipo de la tienda (spec H-03). */
export function FormularioMiembro({ accion, slug }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  // Tras un error vuelve el rol elegido; si no, «Ventas», el más habitual.
  const rolElegido = esAsignable(estado?.valores?.rol) ? estado.valores.rol : "vendedor";

  return (
    <form action={enviar} noValidate className="grid gap-4">
      {estado?.mensaje ? (
        <p role="alert" className="rounded-tarjeta border border-peligro px-3 py-2 text-sm text-peligro">
          {estado.mensaje}
        </p>
      ) : null}
      <input type="hidden" name="slug" value={slug} />
      <Campo
        id="correo"
        name="correo"
        type="email"
        etiqueta="Correo"
        autoComplete="off"
        ayuda={estado?.errores?.correo ? undefined : "La persona ya debe tener cuenta en TaskFlow AI."}
        defaultValue={estado?.valores?.correo ?? ""}
        error={estado?.errores?.correo}
      />
      {/* La clave fuerza a recrear la lista para que muestre el rol devuelto tras un error. */}
      <Selector key={rolElegido} id="rol" name="rol" etiqueta="Rol" opciones={OPCIONES} defaultValue={rolElegido} error={estado?.errores?.rol} />
      <Boton type="submit" disabled={enviando}>
        {enviando ? "Agregando…" : "Agregar"}
      </Boton>
    </form>
  );
}
