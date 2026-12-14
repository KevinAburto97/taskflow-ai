# Guía de uso de TaskFlow AI

Cómo levantar el proyecto, qué puedes hacer hoy en la aplicación y cómo agregar la siguiente historia. Para un resumen, mira el [README](../README.md).

## 1. Levantar la aplicación

Necesitas Node.js 22. Compruébalo con `node -v`; si tienes otra versión y usas nvm, ejecuta `nvm use 22`.

```bash
npm ci
npm run dev
```

Abre http://localhost:3000. Para detener el servidor, pulsa `Ctrl + C` en esa terminal.

No hace falta `.env.local` ni Docker: sin configuración, la aplicación arranca en **modo demostración** (`DATOS_MODO=memoria`) con los datos de ejemplo de `lib/repositorio/datos-demo.ts`.

## 2. Qué hay en la aplicación hoy

| Dirección | Qué muestra |
|---|---|
| `/` | Página de inicio |
| `/registro` | Formulario para crear una cuenta |
| `/login` | Formulario para iniciar sesión |
| `/cuenta` | Tu correo y el botón «Cerrar sesión». Exige sesión |
| `/tienda/nueva` | Formulario para crear tu tienda. Exige sesión |
| `/tienda/<identificador>` | Página pública de la tienda: por ahora, solo su nombre. No exige sesión |
| `/tienda/<identificador>/panel` | Panel de la tienda. Solo entran la dueña, administración y ventas; el resto ve «no encontrada» |
| `/tienda/<identificador>/panel/equipo` | Equipo de la tienda: agregar personas, cambiar roles y quitar. Solo la dueña y administración |
| `/api/salud` | Verificación de vida: responde `{"estado":"ok"}` |

### Modo demostración

Puedes entrar sin crear nada con una cuenta de ejemplo:

| Correo | Contraseña |
|---|---|
| `ana@ejemplo.test` | `demo2026x` |
| `beto@ejemplo.test` | `demo2026x` |

También puedes registrar cuentas nuevas. Ten en cuenta:

- Las cuentas nuevas y las sesiones viven en la memoria del servidor: se borran al reiniciar `npm run dev`. Las dos de ejemplo vuelven a estar siempre.
- Si reinicias el servidor con la sesión abierta, la aplicación te pide iniciar sesión otra vez.
- Solo funciona en desarrollo. En producción con `DATOS_MODO=memoria`, `/login` y `/registro` muestran «El inicio de sesión necesita DATOS_MODO=supabase».
- Para agregar datos de ejemplo de una historia nueva (productos, pedidos), ponlos en `lib/repositorio/datos-demo.ts`.

## 3. Pasar a Supabase local (opcional)

Solo hace falta cuando quieras cuentas y datos que no se borren, o probar contra Supabase Auth real. Necesitas Docker Desktop abierto y la CLI de Supabase instalada.

1. Enciende los servicios locales:
   ```bash
   supabase start
   npm run db:reset
   ```
   `supabase start` imprime la URL de la API y la clave publicable.
2. En `.env.local`, completa estas tres variables con esos valores:
   ```
   DATOS_MODO=supabase
   NEXT_PUBLIC_SUPABASE_URL=<URL que imprimió supabase start>
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<clave publicable>
   ```
3. Reinicia `npm run dev` para que lea los cambios.

`.env.local` contiene claves: no lo subas a git ni lo pegues en el chat. Claude Code tiene bloqueada su lectura.

## 4. Crear una cuenta e iniciar sesión

Funciona igual en modo demostración y con Supabase:

1. Abre `/registro`, escribe tu correo y una contraseña. La contraseña tiene entre 8 y 72 caracteres, con al menos una letra y un número.
2. Al crear la cuenta quedas con la sesión iniciada y llegas a `/`.
3. Abre `/cuenta` para ver tu correo y cerrar sesión.
4. Vuelve a entrar desde `/login`.

Mensajes que puedes ver y qué significan:

| Mensaje | Causa |
|---|---|
| «Escribe un correo válido, por ejemplo nombre@dominio.com» | El correo está mal escrito |
| «Usa entre 8 y 72 caracteres, con al menos una letra y un número» | La contraseña no cumple la regla |
| «Correo o contraseña incorrectos» | El correo no tiene cuenta o la contraseña no coincide. El mensaje es el mismo a propósito |
| «No pudimos completar el registro. Si ya tienes una cuenta, inicia sesión.» | Ese correo ya está registrado |
| «Demasiados intentos. Espera unos minutos y vuelve a intentarlo.» | El servicio limitó los intentos |
| «No pudimos completar la operación. Inténtalo de nuevo.» | El servicio de autenticación falló o tardó más de 10 segundos |

Si abres `/cuenta` sin sesión, te lleva a `/login` y, al entrar, te devuelve a `/cuenta`.

### Crear una tienda

Por ahora solo funciona en modo demostración; con Supabase el formulario aparece deshabilitado.

1. Inicia sesión con `beto@ejemplo.test` (no tiene tienda) o con una cuenta nueva.
2. Abre `/tienda/nueva` y escribe el nombre y el identificador. Puedes escribir el identificador con mayúsculas, espacios o tildes: se convierte solo (`Mi Tienda` → `mi-tienda`) y debajo del campo ves la dirección que resultará.
3. Al crearla llegas al panel, `/tienda/<identificador>/panel`, como dueña.

Para comprobar las restricciones:

- `ana@ejemplo.test` ya es dueña de «Tienda Andina»: `/tienda/nueva` la lleva a `/tienda/tienda-andina/panel`.
- Cierra sesión y abre `/tienda/tienda-andina`: la página pública se ve; `/tienda/tienda-andina/panel` te envía a iniciar sesión.
- Con la sesión de Beto, `/tienda/tienda-andina/panel` responde «no encontrada».
- El identificador `tienda-andina` ya está en uso y `nueva` está reservado: ambos dan error en el campo.

Las tiendas creadas se borran al reiniciar el servidor; «Tienda Andina» siempre vuelve.

### Gestionar el equipo

Solo funciona en modo demostración, igual que crear una tienda.

1. Inicia sesión con `ana@ejemplo.test` y abre el panel de «Tienda Andina»; el enlace «Equipo» lleva a `/tienda/tienda-andina/panel/equipo`.
2. Agrega a `beto@ejemplo.test` con un rol (Administración, Ventas o Cliente). La persona debe tener cuenta: un correo sin registrar da error en el campo.
3. En su fila puedes cambiarle el rol o quitarla. La fila de la dueña no tiene controles.

Para comprobar las restricciones: con rol Ventas, Beto entra al panel pero no ve el enlace «Equipo» y `/panel/equipo` le responde «no encontrada»; con rol Cliente tampoco entra al panel.

Los miembros agregados se borran al reiniciar el servidor.

## 5. Ejecutar las pruebas

```bash
npm test             # unitarias: no necesitan Supabase ni red
npm run typecheck
npm run lint
npm run test:e2e     # de punta a punta, en modo demostración
```

La primera vez que uses las pruebas de punta a punta, instala el navegador: `npx playwright install chromium`.

Por defecto, las pruebas de punta a punta recorren el registro y el inicio de sesión en modo demostración, sin Docker. Para ejecutar los mismos flujos contra Supabase Auth, con Supabase local encendido y sin ningún `npm run dev` abierto:

```bash
E2E_SUPABASE=1 npm run test:e2e
```

Las cuentas de prueba que crean (`e2e-…@ejemplo.test`) se borran con `npm run db:reset`.

## 6. Agregar la siguiente historia

Todas las historias siguen estos pasos. La H-01 es el ejemplo completo: [spec](../specs/H-01.md), pruebas en `tests/unit/auth/` y decisiones en la [bitácora](BITACORA_IA.md).

1. **Elige la historia** en el [backlog](backlog.md). El orden sugerido está al inicio; respeta las dependencias.
2. **Crea una rama**: `git checkout -b historia/h-02-crear-mi-tienda`. No se trabaja en `main`.
3. **Escribe la spec** con Claude Code: `/nueva-historia H-02`. Crea `specs/H-02.md` y no escribe código.
4. **Revisa la spec** con el subagente `revisor-adversarial`: busca criterios vagos, cosas que no se pueden verificar y errores sin cubrir. Decide qué aceptas y anótalo en la bitácora.
5. **Aprueba la spec**: cambia su estado a «aprobada».
6. **Pruebas primero**: pide las pruebas de cada criterio y ejecútalas. Deben fallar. Guarda esa salida: es la «evidencia del rojo» del PR.
7. **Implementa** hasta que pasen. La lógica va en funciones de `lib/` con su prueba; `app/` solo las llama.
8. **Verifica**: `npm test`, `npm run typecheck`, `npm run lint` y `npm run test:e2e`.
9. **Abre el PR** con la plantilla: spec, criterios cubiertos, evidencia del rojo y la tabla de criterio a prueba.

Si el comportamiento cambia durante la implementación, primero cambia la spec.

## 7. Documentos del proyecto

| Documento | Para qué |
|---|---|
| [notas-producto.md](notas-producto.md) | Notas del negocio: qué se vende, a quién y qué le molesta al cliente |
| [research.md](research.md) | Investigación de mercado con sus fuentes |
| [PRD.md](PRD.md) | Problema, usuarios, alcance, métricas y requisitos |
| [backlog.md](backlog.md) | Épicas e historias con criterios numerados; los de error van marcados |
| [BITACORA_IA.md](BITACORA_IA.md) | Qué propuso la IA, qué se aceptó o descartó y por qué |
| [../specs/](../specs/) | Una spec por historia |

## 8. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `El token '&&' no es un separador de instrucciones válido` | PowerShell 5.1 no reconoce `&&`. Usa Git Bash o ejecuta los comandos por separado |
| `"next" no se reconoce como un comando` o `"vitest" no se reconoce` | Las dependencias quedaron incompletas. Cierra el servidor y ejecuta `npm ci` una sola vez, sin otro `npm ci` en paralelo |
| `npm error ENOTEMPTY` durante `npm ci` | Otro proceso usa `node_modules`: un `npm run dev` abierto u otro `npm ci`. Ciérralo y repite |
| `Map.groupBy is not a function` al fallar una prueba | Estás en Node 20. Cambia a Node 22 |
| `Executable doesn't exist` en las pruebas de punta a punta | Falta el navegador: `npx playwright install chromium` |
| `/login` dice que necesita `DATOS_MODO=supabase` | La aplicación corre en producción con `DATOS_MODO=memoria`. Usa `npm run dev` para el modo demostración, o configura Supabase (sección 3) |
| Me pide iniciar sesión otra vez sin haber cerrado sesión | En modo demostración las sesiones se borran al reiniciar el servidor. Vuelve a entrar |
| Mi cuenta nueva ya no existe | En modo demostración las cuentas nuevas se borran al reiniciar el servidor. Usa una de ejemplo o pasa a Supabase |
| `Configuración inválida (.env.local)` al arrancar | Falta una variable o tiene un valor no válido. El mensaje dice cuál |
| Las pruebas de punta a punta con Supabase fallan en `/login` | Hay un `npm run dev` abierto en modo `memoria`. Ciérralo antes de ejecutarlas |
