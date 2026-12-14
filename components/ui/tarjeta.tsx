import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Contenedor con borde y fondo de superficie del design system. */
export function Tarjeta({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-tarjeta border border-borde bg-superficie p-4", className)} {...props} />;
}
