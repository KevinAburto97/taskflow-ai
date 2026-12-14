// PreToolUse hook: bloquea cualquier lectura de archivos .env (excepto .env.example).
// Claude Code pasa el evento como JSON por stdin. Salir con código 2 bloquea
// la herramienta y el texto de stderr se muestra a Claude como error.
let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let input = {};
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const t = input.tool_input || {};
  const target = [t.command, t.file_path, t.path, t.pattern, t.glob]
    .filter(Boolean)
    .join(" ");

  // Coincide con .env, .env.local, .env.production, etc., pero no .env.example
  const envRef = /(^|[\s\/\\"'=:])\.env(?!\.example\b)(\.[\w.-]+)?\b/;

  if (envRef.test(target)) {
    console.error(
      "⛔ Bloqueado: no está permitido leer archivos .env (contienen secretos). " +
      "Usa .env.example para ver qué variables existen."
    );
    process.exit(2);
  }
  process.exit(0);
});
