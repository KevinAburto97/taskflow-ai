import { Tarjeta } from "@/components/ui/tarjeta";

// Página de inicio del starter. Cada módulo del curso la va reemplazando por el producto real.
const hitos = [
  { modulo: "M1", texto: "Harness de Claude Code, PRD, backlog y primera historia desde una spec" },
  { modulo: "M2", texto: "TDD, servidor MCP propio, guardarraíles en CI y evals del harness" },
  { modulo: "M3", texto: "Backend multi-tenant con Supabase y RLS; frontend con design system y E2E" },
  { modulo: "M4", texto: "Búsqueda semántica con pgvector y agente de ventas y soporte con LangGraph" },
  { modulo: "M5", texto: "Reporte de seguridad, pipeline con puertas de calidad y tablero 360" },
  { modulo: "M6", texto: "War Room y Demo Day con el producto en producción" },
];

export default function Inicio() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-acento">DataPath · AI Agentic Engineer</p>
      <h1 className="mt-2 text-4xl font-bold">TaskFlow AI</h1>
      <p className="mt-4 text-texto-suave">
        Tú pones el estándar. Los agentes lo cumplen. Este es tu punto de partida: cada sesión agrega una pieza.
      </p>
      <ul className="mt-10 grid gap-3">
        {hitos.map((h) => (
          <li key={h.modulo}>
            <Tarjeta>
              <span className="font-semibold text-acento">{h.modulo}</span> · {h.texto}
            </Tarjeta>
          </li>
        ))}
      </ul>
    </main>
  );
}
