import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variante = "primario" | "secundario" | "peligro";

const estilos: Record<Variante, string> = {
  primario: "bg-acento text-acento-texto hover:opacity-90",
  secundario: "border border-borde bg-superficie text-texto hover:bg-fondo",
  peligro: "bg-peligro text-white hover:opacity-90",
};

export interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
}

/** Botón del design system. Reúsalo antes de crear otro. */
export function Boton({ variante = "primario", className, type = "button", ...props }: BotonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-tarjeta px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        estilos[variante],
        className,
      )}
      {...props}
    />
  );
}
