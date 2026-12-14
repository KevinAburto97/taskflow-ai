import { NextResponse } from "next/server";

// Verificación de vida para el pipeline y el monitoreo (S14). No expone configuración.
export function GET() {
  return NextResponse.json({ estado: "ok", servicio: "taskflow-ai" });
}
