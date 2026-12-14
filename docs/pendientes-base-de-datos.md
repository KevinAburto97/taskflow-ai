# Pendientes de base de datos

Por ahora TaskFlow AI se trabaja con los datos de ejemplo del modo demostración (`DATOS_MODO=memoria`) y la base de datos no se toca. Aquí se anota cada decisión que pedirá un cambio en la base cuando se conecte Supabase, para no perderla.

Cómo se usa: cada historia que deje algo sin hacer en la base agrega su sección. Al conectar Supabase, cada punto se convierte en una migración en `supabase/migrations/` con su prueba en `supabase/tests/`, y se tacha aquí.

Requisitos para retomarlo: Docker Desktop funcionando y la CLI de Supabase instalada (`supabase start`, `npm run db:reset`, `npm run db:test`).

## H-01 · Registro e inicio de sesión

No requiere migraciones: las cuentas las administra Supabase Auth. Queda por verificar:

- [ ] Correr las E2E contra Supabase local con `E2E_SUPABASE=1`. Hasta hoy solo se han ejecutado en modo demostración.
- [ ] Confirmar los códigos de error reales de Supabase Auth que la aplicación traduce: correo ya registrado (`user_already_exists`), credenciales incorrectas (`invalid_credentials`) y límite de intentos (429).
- [ ] Desactivar la confirmación de correo en el proyecto alojado. En local ya está en `supabase/config.toml` (`enable_confirmations = false`).
- [ ] Decidir si la regla de la contraseña (8 a 72 caracteres, letra y número) también se configura en Supabase Auth. Hoy solo la aplica el servidor de la aplicación.

## H-02 · Crear mi tienda

| # | Decisión de la spec | Cambio en la base |
|---|---|---|
| 1 | La página `/tienda/<identificador>` es pública, pero un visitante no puede listar las tiendas (reglas 11 y 15) | **Migración:** función `public.tienda_publica(p_slug text)` que devuelve solo `nombre` y `slug` de una tienda. `security definer` con `search_path` vacío, ejecutable por `anon` y `authenticated`. No se agrega ninguna política a `organizaciones` |
| 2 | La tienda y la membresía `duena` se crean juntas (regla 2) | Ninguno: ya existe `crear_organizacion(p_nombre, p_slug)` en la migración base. Falta escribir `lib/tiendas/repositorio-supabase.ts` y enchufarlo en `lib/tiendas/repositorio.ts` |
| 3 | Una persona es dueña de una sola tienda (regla 9) | **Opcional.** Hoy el límite vive en la aplicación y dos envíos simultáneos podrían saltárselo. Para cerrarlo: índice único parcial en `miembros (usuario_id) where rol = 'duena'`. Ojo: ese índice también impediría que H-03 nombre dueña de una segunda tienda a la misma persona, y habría que quitarlo si se permite tener varias tiendas |
| 4 | El identificador empieza y termina con letra o número, y `nueva` está reservado (reglas 4 a 6) | **Opcional.** La restricción actual de `organizaciones.slug` (`^[a-z0-9-]{3,40}$`) es más amplia: acepta `-tienda-` y `nueva`. La aplicación ya lo valida; ajustar la restricción lo haría valer también para quien escriba directo en la base |
| 5 | Mensajes de error (reglas 7 y 18) | Ninguno en la base. Confirmar contra Supabase local los códigos que el repositorio traducirá: `23505` (identificador repetido) y `23514` (restricción), y la excepción «Necesitas iniciar sesión» |
| 6 | Aislamiento entre tiendas (regla 16) | **Prueba pgTAP nueva:** `supabase/tests/01_crear_organizacion.test.sql`. Debe comprobar que `crear_organizacion` deja a quien la llama como `duena`, que rechaza un identificador repetido sin dejar nada a medias, que no se puede llamar sin sesión, que la dueña de una tienda no ve la otra, y que un visitante obtiene una tienda por `tienda_publica` pero ninguna fila de la tabla |
| 7 | Tienda de ejemplo (regla 20) | `supabase/seed.sql` ya tiene «Tienda Andina» y «Bodega Pacífico», pero sin miembros. Agregar a Ana como `duena` de Tienda Andina necesita que su cuenta exista en `auth.users` del entorno local |
| 8 | Límite de espera de 10 segundos para toda la operación (regla 18) | Ninguno en el esquema. Con una base real, la creación puede terminar después del límite: la persona ve el error, pero la tienda queda creada y al reintentar vería «Ya tienes una tienda». Decidir entonces si hace falta un criterio o una comprobación al reintentar |

Al terminar estos puntos hay que quitar de la spec H-02 la sección «Limitación temporal», el aviso «Crear una tienda con Supabase todavía no está disponible» del código y su prueba en `tests/unit/tiendas/servicio.test.ts`.

## H-03 · Agregar miembros y asignar roles

Spec aprobada (`specs/H-03.md`). Lo que pedirá la base cuando se conecte:

| # | Decisión de la spec | Cambio en la base |
|---|---|---|
| 1 | Se agrega a una persona por su correo, que debe tener cuenta (reglas 5 y 8) | **Migración:** función `security definer` que busca una cuenta por correo y la agrega a la tienda, ejecutable solo por `duena` y `admin` de esa tienda. Los clientes no pueden leer `auth.users`, así que no basta con una consulta |
| 2 | La dueña no se puede quitar ni cambiar de rol (regla 11) | **Migración.** Las políticas actuales de `miembros` permiten que un `admin` cambie el rol de la dueña o la quite. Hace falta excluir las filas con rol `duena` de las políticas de `update` y `delete`, o un disparador |
| 3 | El rol `duena` no se asigna (regla 6) | **Migración.** La política de `insert` y la de `update` de `miembros` hoy aceptan cualquier rol. Hay que impedir `duena` en el `with check` |
| 4 | La lista muestra el correo de cada miembro (regla 14) | **Migración:** una función o vista que devuelva el correo junto al rol, solo para quien gestiona la tienda. `miembros` guarda `usuario_id`, no el correo |
| 5 | Solo `duena` y `admin` ven el equipo (reglas 1 y 15) | Decidir si se mantiene la política actual, que deja a **cualquier miembro** leer `miembros` de su tienda, o se restringe. La aplicación ya lo restringe |
| 6 | Aislamiento y permisos (reglas 4 y 15) | **Prueba pgTAP nueva** para: un `vendedor` o `cliente` no agrega, cambia ni quita; un miembro de otra tienda no ve el equipo; nadie quita ni cambia a la dueña |
| 7 | Si el servicio falla o no responde, «el equipo queda como estaba» (C13) | Ninguno en el esquema. Con una base real, un cambio puede aplicarse después de que venció el límite de espera: la persona ve el error, pero el rol cambió o el miembro se quitó. Decidir entonces si se reformula el criterio |
