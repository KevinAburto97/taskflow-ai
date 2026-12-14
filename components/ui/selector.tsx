import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SelectorProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> {
  /** Identificador único en la página: enlaza la etiqueta, la lista y el mensaje de error. */
  id: string;
  etiqueta: string;
  opciones: readonly { valor: string; texto: string }[];
  error?: string;
}

/** Lista desplegable del design system: etiqueta, opciones y error anunciado a lectores de pantalla. */
export function Selector({ id, etiqueta, opciones, error, className, ...props }: SelectorProps) {
  const idError = error ? `${id}-error` : undefined;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {etiqueta}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={idError}
        className={cn(
          "rounded-tarjeta border bg-superficie px-3 py-2 text-sm text-texto outline-none focus-visible:ring-2 focus-visible:ring-acento disabled:cursor-not-allowed disabled:opacity-50",
          error ? "border-peligro" : "border-borde",
          className,
        )}
        {...props}
      >
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.texto}
          </option>
        ))}
      </select>
      {error ? (
        <p id={idError} role="alert" className="text-sm text-peligro">
          {error}
        </p>
      ) : null}
    </div>
  );
}
