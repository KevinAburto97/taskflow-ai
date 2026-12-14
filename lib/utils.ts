import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Une clases de Tailwind sin duplicados (mismo helper que usa Shadcn/UI). */
export function cn(...entradas: ClassValue[]): string {
  return twMerge(clsx(entradas));
}
