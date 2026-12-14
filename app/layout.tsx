import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TaskFlow AI", template: "%s · TaskFlow AI" },
  description: "Tienda con catálogo, carrito y un agente de ventas y soporte, construida con agentes de IA.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-fondo text-texto antialiased">{children}</body>
    </html>
  );
}
