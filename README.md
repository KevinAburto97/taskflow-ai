# TaskFlow AI

Tienda en línea de equipos y materiales de construcción, con un asistente de ventas y soporte dentro del producto. Cada tienda es una organización aislada de las demás. Es el proyecto del Bootcamp **AI Agentic Engineer** de DataPath y se construye historia por historia con Claude Code.

¿Primera vez aquí? Sigue la [guía de uso](docs/guia-de-uso.md).

## Estado actual

| Historia | Qué hace | Estado |
|---|---|---|
| H-01 · Registro e inicio de sesión | Crear cuenta, iniciar y cerrar sesión, rutas protegidas | Implementada ([spec](specs/H-01.md)) |
| H-02 · Crear mi tienda | Crear la tienda, página pública y panel privado | Implementada solo en modo demostración ([spec](specs/H-02.md)); lo que falta para Supabase está en [pendientes](docs/pendientes-base-de-datos.md) |
| H-14 · Botón de inicio según la sesión | Botón principal de la página de inicio | Spec en borrador ([spec](specs/H-14.md)) |
| H-03 · Agregar miembros y asignar roles | Equipo de la tienda: agregar, cambiar roles y quitar | Hecha en modo demostración ([spec](specs/H-03.md), [documentación](docs/tecnica/H-03-equipo-de-la-tienda.md)); falta la base de datos |
| H-04 a H-26 | Catálogo, carrito, pedidos, alquiler, cotizaciones y asistente | En el [backlog](docs/backlog.md) |

El producto completo está descrito en el [PRD](docs/PRD.md).

## Requisitos

- Node.js 22 (`node -v`) y npm. El archivo `.nvmrc` fija la versión.
- Git Bash en Windows, o una terminal de macOS o Linux, con `jq`.
- Docker Desktop y la CLI de Supabase, solo para usar la base de datos real. Sin ellos la aplicación funciona en modo demostración, con datos de ejemplo.

## Arrancar

```bash
npm ci
cp .env.example .env.local      # opcional: solo si vas a usar Supabase o el asistente
npm run typecheck && npm test   # deben pasar
npm run dev                     # http://localhost:3000
```

En PowerShell de Windows 10, `&&` no funciona: usa Git Bash o ejecuta los comandos uno por uno.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta la aplicación en http://localhost:3000 |
| `npm test` | Pruebas unitarias (Vitest), sin red ni claves |
| `npx vitest run tests/unit/auth/servicio.test.ts` | Un solo archivo de pruebas |
| `npm run typecheck` · `npm run lint` | Tipos y estilo |
| `npm run test:e2e` | Pruebas de punta a punta (Playwright). Una vez: `npx playwright install chromium` |
| `supabase start` | Base de datos y autenticación locales (necesita Docker) |
| `npm run db:reset` | Aplica migraciones y datos de prueba |
| `npm run db:test` | Pruebas de aislamiento entre tiendas (pgTAP) |

## Modos de datos

No hace falta `.env.local` ni Docker: sin configuración, la aplicación usa `DATOS_MODO=memoria` y los datos de ejemplo de `lib/repositorio/datos-demo.ts`.

| Valor de `DATOS_MODO` | Qué funciona | Qué necesita |
|---|---|---|
| `memoria` (por defecto) | Todo, en **modo demostración**: cuentas y sesiones en la memoria del servidor. Las cuentas nuevas se borran al reiniciarlo | Nada |
| `supabase` | Cuentas, sesión y base de datos reales | `supabase start` y las dos variables `NEXT_PUBLIC_SUPABASE_*` en `.env.local` |

Cuentas de ejemplo del modo demostración: `ana@ejemplo.test` y `beto@ejemplo.test`, con la contraseña `demo2026x`.

El modo demostración solo existe en desarrollo (`npm run dev`). En una versión de producción con `DATOS_MODO=memoria` el inicio de sesión queda deshabilitado, para no publicar cuentas con contraseña conocida.

## Modelo del asistente: gratis

El asistente llama a un modelo que eliges con `MODELO_CHAT`:

| Valor | Proveedor | Clave |
|---|---|---|
| `google-genai:gemini-3.5-flash-lite` | Gemini, plan gratuito de Google AI Studio | `GOOGLE_API_KEY` |
| `google-genai:gemini-3.6-flash` | Gemini Flash, más capaz y con menos cuota gratuita | `GOOGLE_API_KEY` |
| `openrouter:<modelo>:free` | Modelos gratuitos de OpenRouter | `OPENROUTER_API_KEY` |

Cambiar de modelo no cambia código. Las pruebas usan modelos falsos: nunca gastan cuota. El asistente todavía no está construido; llega con las historias H-12 en adelante.

## Estructura

| Carpeta | Contenido |
|---|---|
| `app/` | Rutas y pantallas (Next.js 16, App Router) |
| `components/ui/` | Design system: botón, tarjeta y campo de formulario |
| `lib/` | Lógica sin React: entorno, autenticación, datos de ejemplo (`lib/repositorio/`), Supabase y modelo |
| `supabase/` | Migraciones, datos de prueba y pruebas pgTAP |
| `specs/` | Una spec por historia; se aprueba antes del código |
| `docs/` | PRD, backlog, notas, research, bitácora y esta guía |
| `tests/` · `e2e/` | Pruebas unitarias y de punta a punta |
| `.claude/` | Permisos, hook que bloquea `.env`, skill `nueva-historia` y subagente `revisor-adversarial` |

## Cómo se trabaja

Cada cambio sigue el mismo orden: historia del backlog → spec aprobada → pruebas en rojo → código → verde → revisión adversarial → PR. Las reglas están en [CLAUDE.md](CLAUDE.md) y el detalle, con ejemplos, en la [guía de uso](docs/guia-de-uso.md).

Tres reglas que no se negocian: nada de secretos en el chat ni en git, toda tabla lleva `organizacion_id` con RLS, y nada entra a `main` sin PR.
