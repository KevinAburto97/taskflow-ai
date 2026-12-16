---
name: auditar-reglas
description: Audita las reglas de CLAUDE.md contra los últimos commits y entrega una tabla con regla, commits aplicables, violaciones y evidencia (commit, archivo, línea). Úsala cuando quieras saber si el historial cumple las reglas del proyecto, antes de un PR o al cerrar una sesión. Solo lee y reporta; no modifica archivos.
---

# /auditar-reglas

Alcance opcional: `$ARGUMENTS` (un número de commits o un rango, por ejemplo `10` o `main..HEAD`). Si viene vacío, audita `HEAD~30..HEAD` (o todos los commits si hay menos de 30).

## 0. Reglas de la auditoría

- **Solo lees y reportas.** No creas, modificas ni borras archivos. No haces `checkout`, `reset`, `commit`, `push` ni `stash`. Solo comandos git de lectura (`log`, `show`, `diff`, `rev-list`, `branch`, `ls-tree`, `grep`).
- **Nunca leas el contenido** de `.env*` (salvo `.env.example`) ni de `.pem` / `.key`, tampoco desde el historial. Para esos archivos usa solo `--name-status` / `--stat`: basta con saber que fueron commiteados. En cualquier `git show` / `git diff` con contenido añade la exclusión `-- . ':!.env*' ':!*.pem' ':!*.key'`.
- **Sin evidencia no hay violación.** Cada violación cita `commit (hash corto) · archivo:línea` visto en una salida real. Lo que el historial no permite comprobar va a «No verificable».

## 1. Extraer las reglas

1. Lee `CLAUDE.md` con Read. Toma cada regla de las secciones «Reglas de seguridad», «Tus reglas» y «Cómo encajan las piezas», y las convenciones obligatorias de «Stack» y «Estructura».
2. Numera las reglas (R1, R2…) con su texto resumido. No inventes reglas que no estén en el archivo. Si una regla aparece dos veces con otra redacción, cuenta como una y dilo.

## 2. Obtener los commits

```bash
git log -n 30 --format='%h|%ad|%an|%s' --date=short
git log -n 30 --name-status --format='--- %h %s'
```

Si `$ARGUMENTS` es un número, reemplaza el `30`; si es un rango, úsalo en lugar de `-n 30`.

Para cada regla decide qué commits son **aplicables** (los que tocan archivos dentro de su ámbito). Un commit que no toca el ámbito no cuenta.

## 3. Chequeos por regla

| Regla (tipo) | Ámbito: commits aplicables | Es violación cuando |
|---|---|---|
| Secretos fuera del repo (`.env*`, `.pem`, `.key`) | Todos | `--name-status` muestra `A` / `M` de `.env`, `.env.local`, `*.pem`, `*.key` (no `.env.example`). Línea: `—`. |
| Claves solo en servidor (`lib/env.ts`) | Commits que tocan `app/`, `components/`, `lib/` | `process.env.` fuera de `lib/env.ts`, o un import de `lib/env` en un archivo con `"use client"`, o `NEXT_PUBLIC_` con nombre de secreto (`KEY`, `SECRET`, `SERVICE_ROLE`, `TOKEN`). |
| Esquema solo por migración | Commits que tocan SQL o `supabase/` | `CREATE TABLE` / `ALTER TABLE` en un `.sql` fuera de `supabase/migrations/` (el seed solo puede insertar datos). |
| Tabla nueva con `organizacion_id`, RLS y `es_miembro()` | Commits que añaden `CREATE TABLE` en migraciones | En el mismo commit falta la columna `organizacion_id`, `ENABLE ROW LEVEL SECURITY` o una `CREATE POLICY` que use `es_miembro(`. |
| Nunca push a `main` | Commits alcanzables desde `main` / `origin/main` | `git log --first-parent main` muestra commits que no son merge de PR después de la importación del starter. Si no hay remoto ni merges, es «No verificable» (git no registra quién hizo push). |
| `lib/` sin React | Commits que tocan `lib/` | Import de `react`, `react-dom` o JSX / `"use client"` en `lib/**`. |
| TypeScript estricto | Commits que tocan `tsconfig.json` o `.ts` / `.tsx` | `"strict": false` en `tsconfig.json`, o `@ts-ignore` / `@ts-nocheck` / `: any` añadidos en el diff. |
| Pruebas en su carpeta (`tests/`, `e2e/`) | Commits que añaden `*.test.ts` / `*.spec.ts` | El archivo de prueba se añade fuera de `tests/` o `e2e/`. |
| Versiones fijas en `package.json` | Commits que tocan `package.json` | Una línea añadida con `^` o `~` en una versión. |
| Todo en español (código, specs y commits) | Todos | El mensaje del commit está en otro idioma. En identificadores, solo si el caso es claro (un archivo o una función nueva con nombre en otro idioma). |
| Spec antes que código | Commits que añaden código de una historia en `app/` o `lib/` | No existe `specs/H-XX.md` de esa historia en ese commit ni en uno anterior (`git ls-tree -r --name-only <hash> specs/`). |
| Solo modelos gratuitos | Commits que tocan `lib/ia/`, `.env.example` o configuración | Una línea añadida con un modelo de pago como valor por defecto. |

Para obtener la línea exacta de un hallazgo en un diff:

```bash
git show <hash> -U0 -- <archivo>            # la cabecera @@ +N indica la línea nueva
git grep -n '<patrón>' <hash> -- <ruta>     # línea en el árbol de ese commit
```

## 4. Regla de evidencia

- Cada fila de violación cita algo que viste en una salida real de git: `hash · archivo:línea`.
- Antes de emitir la tabla, vuelve a ejecutar `git grep -n` o `git show -U0` sobre cada evidencia y confirma que dice lo que afirmas.
- Si la violación es la existencia de un archivo (por ejemplo, un `.env` commiteado), usa `—` como línea.

## 5. Salida

1. Una línea con el rango auditado: «Commits auditados: N (`<hash más antiguo>`..`<hash más reciente>`)».
2. La tabla, una fila por regla, incluidas las que tienen 0 violaciones. La fila siguiente solo muestra el formato:

| Regla | Commits aplicables | Violaciones | Evidencia (commit, archivo, línea) |
|---|---|---|---|
| R3 · Esquema solo por migración | 2 (`a1b2c3d`, `e4f5a6b`) | 1 | `e4f5a6b` · `supabase/seed.sql:14` — `CREATE TABLE pedidos` fuera de migraciones |

3. **Resumen**: total de reglas, reglas con violaciones y total de violaciones.
4. **No verificable**: reglas o partes de reglas que el historial no permite comprobar y el motivo (por ejemplo, «Claude no lee `.env`» es una regla de comportamiento, no deja rastro en git).

No propongas aplicar correcciones ni edites archivos. Termina después del informe.
