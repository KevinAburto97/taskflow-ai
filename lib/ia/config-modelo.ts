// Configuración del modelo del PRODUCTO (el chat y el agente de TaskFlow AI).
// Se elige con una variable de entorno "proveedor:modelo"; cambiar de modelo no cambia código.
//   google-genai:gemini-3.5-flash-lite                 → Gemini, plan gratuito de Google AI Studio
//   google-genai:gemini-3.6-flash                      → alternativa: Flash, más capaz y con menos cuota gratuita
//   openrouter:meta-llama/llama-3.3-70b-instruct:free  → modelos gratuitos de OpenRouter
//   falso:guionado                                     → modelo de pruebas (sin red ni claves)
// Claude Code (tu suscripción) no da API key: no sirve como modelo del producto.

export type Proveedor = "google-genai" | "openrouter" | "falso";

export interface ConfigModelo {
  proveedor: Proveedor;
  modelo: string;
  apiKey?: string;
}

const PROVEEDORES: readonly Proveedor[] = ["google-genai", "openrouter", "falso"];
const CLAVE_POR_PROVEEDOR: Record<Proveedor, string | null> = {
  "google-genai": "GOOGLE_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  falso: null,
};

/** Convierte "proveedor:modelo" en una configuración. El modelo puede tener ":" (por ejemplo ":free"). */
export function parsearModelo(valor: string, env: Record<string, string | undefined> = {}): ConfigModelo {
  const separador = valor.indexOf(":");
  if (separador <= 0 || separador === valor.length - 1) {
    throw new Error(`Modelo inválido "${valor}". Usa el formato proveedor:modelo, por ejemplo google-genai:gemini-3.5-flash-lite`);
  }
  const proveedor = valor.slice(0, separador) as Proveedor;
  const modelo = valor.slice(separador + 1);
  if (!PROVEEDORES.includes(proveedor)) {
    throw new Error(`Proveedor "${proveedor}" no soportado. Opciones: ${PROVEEDORES.join(", ")}`);
  }
  const variable = CLAVE_POR_PROVEEDOR[proveedor];
  const apiKey = variable ? env[variable] || undefined : undefined;
  if (variable && !apiKey) {
    throw new Error(`Falta ${variable} en .env.local para usar ${proveedor}`);
  }
  return { proveedor, modelo, apiKey };
}
