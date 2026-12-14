import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface CampoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  /** Identificador único en la página: enlaza la etiqueta, la entrada y el mensaje de error. */
  id: string;
  etiqueta: string;
  ayuda?: string;
  error?: string;
}

/** Campo de formulario del design system: etiqueta, entrada y error anunciado a lectores de pantalla. */
export function Campo({ id, etiqueta, ayuda, error, className, ...props }: CampoProps) {
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {etiqueta}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[idError, idAyuda].filter(Boolean).join(" ") || undefined}
        className={cn(
          "rounded-tarjeta border bg-superficie px-3 py-2 text-sm text-texto outline-none focus-visible:ring-2 focus-visible:ring-acento disabled:cursor-not-allowed disabled:opacity-50",
          error ? "border-peligro" : "border-borde",
          className,
        )}
        {...props}
      />
      {ayuda ? (
        <p id={idAyuda} className="text-xs text-texto-suave">
          {ayuda}
        </p>
      ) : null}
      {error ? (
        <p id={idError} role="alert" className="text-sm text-peligro">
          {error}
        </p>
      ) : null}
    </div>
  );
}
