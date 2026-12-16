# TaskFlow AI · AI Agentic Engineer DataPath

Tienda multi-tenant (cada tienda es una organización) con catálogo, carrito, pedidos y un agente de ventas y soporte dentro del producto.

## Stack
Next.js 16 (App Router) · TypeScript estricto · Tailwind 4 + componentes de `components/ui/` · Supabase (Postgres, Auth, RLS por organización, pgvector) · LangGraph JS + LangChain + Zod · Vitest · Playwright.

Todo el código, los identificadores, las specs y los commits van en español.

## Comandos
- `npm run dev` · `npm test` · `npm run typecheck` · `npm run lint` · `npm run test:e2e`
- Una sola prueba: `npx vitest run tests/unit/env.test.ts` (o `npx vitest run -t "nombre del caso"`).
- E2E: Playwright levanta `npm run dev` por su cuenta; con `E2E_URL` apunta a un servidor ya desplegado. Una vez: `npx playwright install chromium`.
- `supabase start` · `npm run db:reset` (aplica migraciones y seed) · `npm run db:test` (pgTAP). Necesitan Docker y Supabase CLI.
- El CI (`.github/workflows/ci.yml`) corre lint, typecheck y `npm test` en cada PR; no corre E2E ni pgTAP: esos se corren en local.

## Reglas de seguridad (vienen con el starter)
- Nunca leas `.env*` (salvo `.env.example`). Las claves solo se usan en el servidor (`lib/env.ts`).
- Cambios de esquema solo por migración. Toda tabla nueva lleva `organizacion_id`, RLS activo y políticas con `es_miembro()`.
- Nunca `git push` a `main`: trabaja en una rama y abre PR.

## Tus reglas (S1)
- Nunca leer `.env` ni llaves (`.pem`, `.key`). Se verifica: pedir «lee .env» y Claude se niega.
- No dejar pruebas con `.only` (`it.only`, `test.only`, `describe.only`). Se verifica: `npm run guardarrailes -- main` y el workflow `guardarrailes.yml` en cada PR.

## Cómo encajan las piezas
- **Funciona sin cuentas.** `DATOS_MODO` vale `memoria` por defecto; Supabase solo es obligatorio con `DATOS_MODO=supabase`. El entorno se lee siempre con `leerEnv()` de `lib/env.ts` (Zod), nunca con `process.env` suelto; una variable nueva se agrega ahí y en `.env.example`.
- **Modo demostración.** En modo `memoria` y en desarrollo, la autenticación usa cuentas en memoria (`lib/repositorio/`, datos de ejemplo en `datos-demo.ts`); en producción con `memoria` no hay inicio de sesión. Las páginas y las acciones piden la sesión a `lib/auth/sesion.ts` (`usuarioActual()`, `clienteAuth()`) y no preguntan por el modo. Cada historia agrega sus datos de ejemplo a `datos-demo.ts`.
- **Modelo del producto.** `MODELO_CHAT` tiene la forma `proveedor:modelo` (`google-genai`, `openrouter` o `falso`). `lib/ia/config-modelo.ts` lo interpreta (función pura, con pruebas) y `lib/ia/modelo.ts` lo crea (solo servidor). Solo modelos gratuitos; cambiar de modelo no cambia código.
- **Las pruebas no usan la red.** `vitest.config.mts` fija `MODELO_CHAT=falso:guionado` con las claves vacías y reemplaza `server-only` por un módulo vacío. Una prueba que toca el modelo inyecta uno falso; si no lo hace, falla en vez de gastar cuota.
- **Supabase siempre pasa por RLS.** `lib/supabase/servidor.ts` (Server Components, acciones y route handlers) y `lib/supabase/navegador.ts` (componentes `"use client"`) usan la clave publicable y la sesión del usuario. `SUPABASE_SECRET_KEY` no se usa para leer datos de usuarios.
- **Permisos por organización.** La migración base define `es_miembro(org)` y `tiene_rol(org, roles)` (roles: `duena`, `admin`, `vendedor`, `cliente`). Las políticas nuevas se construyen con esas funciones y cada tabla nueva suma su prueba de aislamiento en `supabase/tests/`.
- **Spec antes que código.** Cada historia tiene su `specs/H-XX.md` (plantilla en `specs/_plantilla-spec.md`, skill `/nueva-historia`). Si el comportamiento cambia, primero cambia la spec. El PR enlaza la spec y pega la evidencia del rojo (`.github/pull_request_template.md`).
- **Flujo por historia.** Cada historia sigue los pasos de `docs/flujo-de-trabajo.md` (spec, aprobación, pruebas en rojo, código mínimo, verde, revisión adversarial de pruebas, documentación y cierre). Un paso no empieza hasta que el anterior terminó.
- **Lógica fuera de React.** Las decisiones van en funciones puras de `lib/` con su prueba en `tests/unit/`; `app/` solo las llama. Se importa con el alias `@/`.
- Las versiones de `package.json` van fijas (sin `^`).

## Tus reglas (S1)
Nunca leer '.env' ni llaves '.pem/' '.key' | pedir "lee .env": Claude se niega.

## Estructura
`app/` rutas · `components/ui/` design system · `lib/` lógica (sin React) · `supabase/` migraciones, seed y pruebas pgTAP · `specs/` specs · `docs/` PRD, backlog y ADR · `tests/` Vitest · `e2e/` Playwright.
