# H-02 · Crear mi tienda: flujo y funciones

Documentación técnica de la historia H-02 tal como está implementada hoy, en modo demostración (datos en memoria). El contrato de negocio está en [`specs/H-02.md`](../../specs/H-02.md); aquí se explica cómo viaja una petición por el código y qué recibe y devuelve cada función.

## 1. Flujo: crear una tienda

Desde que la persona envía el formulario de `/tienda/nueva` hasta que llega al panel o ve un error.

```mermaid
flowchart TD
    A["Persona envía el formulario<br/>/tienda/nueva"] --> B{"proxy.ts<br/>¿hay cookie de sesión?"}
    B -- No --> L["Redirige a<br/>/login?siguiente=%2Ftienda%2Fnueva"]
    B -- Sí --> C["accionCrearTienda<br/>app/tienda/acciones.ts"]
    C --> D{"usuarioActual()<br/>¿la sesión es válida?"}
    D -- No --> L
    D -- Sí --> E["repositorioTiendas()<br/>elige el repositorio según el modo"]
    E --> F["crearTienda(entrada, deps)<br/>lib/tiendas/servicio.ts"]
    F --> G{"¿Hay repositorio?"}
    G -- "No (modo Supabase)" --> X1["Aviso: Crear una tienda con Supabase<br/>todavía no está disponible"]
    G -- Sí --> H{"esquemaTienda<br/>convierte y valida"}
    H -- Inválido --> X2["Error en el campo<br/>nombre o identificador"]
    H -- Válido --> I{"misTiendas()<br/>¿ya es dueña de una?"}
    I -- Sí --> X3["Aviso: Ya tienes una tienda"]
    I -- "Falla o tarda más de 10 s" --> X5
    I -- No --> J{"repositorio.crear()"}
    J -- "Identificador en uso" --> X4["Error en el campo:<br/>Ese identificador ya está en uso"]
    J -- "Sin sesión" --> L
    J -- "Falla o tarda más de 10 s" --> X5["Aviso: No pudimos completar<br/>la operación. Inténtalo de nuevo."]
    J -- Creada --> K["Redirige a<br/>/tienda/identificador/panel"]
    X1 --> R["El formulario vuelve con el aviso,<br/>el nombre y el identificador convertido"]
    X2 --> R
    X3 --> R
    X4 --> R
    X5 --> R
```

## 2. Flujo: quién entra a cada ruta de la tienda

```mermaid
flowchart TD
    P["Petición a /tienda/..."] --> Q{"¿Qué ruta es?"}
    Q -- "/tienda/identificador<br/>pública" --> PUB{"publicaPorSlug()<br/>¿existe la tienda?"}
    PUB -- No --> N404["No encontrada (404)"]
    PUB -- Sí --> PV["Muestra el nombre.<br/>Con rol de panel: enlace Ir al panel"]
    Q -- "/tienda/nueva<br/>privada" --> S1{"¿Sesión válida?"}
    S1 -- No --> LG["Redirige a /login?siguiente=..."]
    S1 -- Sí --> S2{"¿Ya es dueña<br/>de una tienda?"}
    S2 -- Sí --> PAN["Redirige al panel de su tienda"]
    S2 -- No --> FORM["Muestra el formulario"]
    Q -- "/tienda/identificador/panel<br/>privada" --> T1{"¿Sesión válida?"}
    T1 -- No --> LG
    T1 -- Sí --> T2{"miTiendaPorSlug()<br/>¿es miembro?"}
    T2 -- No --> N404
    T2 -- Sí --> T3{"entraAlPanel(rol)<br/>dueña, admin o vendedor"}
    T3 -- No --> N404
    T3 -- Sí --> PANEL["Muestra el panel:<br/>nombre, rol y dirección pública"]
```

La sesión se comprueba dos veces en las rutas privadas: `proxy.ts` mira que exista la cookie y la página comprueba que sea válida. Quien no puede entrar al panel recibe la misma respuesta (404) tanto si la tienda no existe como si no es miembro o es `cliente`.

## 3. Funciones: qué reciben, qué devuelven y sus errores

Ninguna de estas funciones lanza errores hacia quien la llama, salvo que se indique: los problemas se devuelven como un resultado con `ok: false` o como `null`.

### Validación · `lib/tiendas/esquemas.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `convertirSlug(texto)` | `texto: string`, lo que la persona escribió | `string`: en minúsculas, sin tildes, con guiones en lugar de espacios y símbolos, sin guiones repetidos ni en los extremos. Puede ser `""` | Ninguno |
| `esquemaTienda.safeParse(datos)` | `{ nombre: unknown, slug: unknown }`. Un campo ausente se trata como vacío | Si es válido: `{ success: true, data: { nombre, slug } }`, con el nombre sin espacios en los extremos y el identificador ya convertido | `{ success: false, error }` con un mensaje por campo; ver la tabla siguiente |

Mensajes de validación de `esquemaTienda`:

| Campo | Situación | Mensaje |
|---|---|---|
| `nombre` | Vacío o solo espacios | «Escribe el nombre de la tienda» |
| `nombre` | Menos de 2 o más de 80 caracteres | «El nombre debe tener entre 2 y 80 caracteres» |
| `slug` | Vacío o solo espacios | «Escribe un identificador para la dirección de tu tienda» |
| `slug` | Convertido, queda con menos de 3 o más de 40 caracteres | «El identificador debe tener entre 3 y 40 caracteres, entre letras, números y guiones» |
| `slug` | Convertido, es `nueva` | «Ese identificador está reservado. Prueba con otro.» |

### Servicio · `lib/tiendas/servicio.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `crearTienda(entrada, deps)` | `entrada: { nombre: unknown, slug: unknown }` y `deps: { repositorio: RepositorioTiendas \| null, limiteMs?: number }`. `limiteMs` es la espera máxima por consulta; por defecto, 10 000 | `{ ok: true, destino: "/tienda/<slug>/panel" }` | Ver la tabla siguiente. Nunca lanza |
| `rutaDePanel(slug)` | `slug: string` | `"/tienda/<slug>/panel"` | Ninguno |
| `rutaPublica(slug)` | `slug: string` | `"/tienda/<slug>"` | Ninguno |

Resultados de error de `crearTienda`. Todos, menos el de sesión, incluyen `valores: { nombre, slug }` para rellenar el formulario (el identificador, ya convertido):

| Situación | Resultado |
|---|---|
| `repositorio` es `null` (modo Supabase, limitación temporal) | `{ ok: false, mensaje: "Crear una tienda con Supabase todavía no está disponible", valores }` |
| Datos inválidos | `{ ok: false, errores: { nombre?, slug? }, valores }`. No se llama al repositorio |
| La persona ya es `duena` de una tienda | `{ ok: false, mensaje: "Ya tienes una tienda", valores }` |
| El identificador ya está en uso | `{ ok: false, errores: { slug: "Ese identificador ya está en uso. Prueba con otro." }, valores }` |
| No hay sesión | `{ ok: false, sinSesion: true }` |
| El repositorio falla, lanza un error o no responde a tiempo | `{ ok: false, mensaje: "No pudimos completar la operación. Inténtalo de nuevo.", valores }`, sin detalle técnico |

`crearTienda` hace dos consultas seguidas (`misTiendas` y `crear`) bajo un solo límite de espera: 10 segundos para toda la operación.

### Repositorio de tiendas · `lib/tiendas/tipos.ts`

`RepositorioTiendas` es el contrato de acceso a datos. Siempre trabaja para una persona concreta (la que tiene la sesión) o para un visitante. Hoy lo cumple `crearRepositorioMemoria`; el de Supabase está pendiente.

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `crear(datos)` | `{ nombre: string, slug: string }`, ya validados | `{ ok: true, tienda: { nombre, slug } }`. Crea la tienda y la membresía `duena` juntas | `{ ok: false, motivo: "sin_sesion" }` si es un visitante · `{ ok: false, motivo: "slug_en_uso" }` si el identificador existe · `{ ok: false, motivo: "fallo" }` reservado para el repositorio de Supabase |
| `misTiendas()` | Nada | `TiendaConRol[]`: `{ id, nombre, slug, rol }` de cada tienda de la que la persona es miembro | Sin sesión devuelve `[]` |
| `publicaPorSlug(slug)` | `slug: string` | `{ nombre, slug }`. No necesita sesión y no incluye el `id` | `null` si la tienda no existe |
| `miTiendaPorSlug(slug)` | `slug: string` | `{ id, nombre, slug, rol }` | `null` si no hay sesión, si la tienda no existe o si la persona no es miembro: los tres casos son indistinguibles |
| `entraAlPanel(rol)` | `rol: "duena" \| "admin" \| "vendedor" \| "cliente"` | `true` para `duena`, `admin` y `vendedor`; `false` para `cliente` | Ninguno |

### Elegir el repositorio · `lib/tiendas/repositorio.ts` y `lib/repositorio/tiendas-memoria.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `repositorioTiendas()` | Nada. Lee el modo de datos y la sesión. Solo servidor | `RepositorioTiendas` para la persona con sesión o para un visitante | `null` si el modo no es demostración. Lanza si la configuración del entorno es inválida |
| `crearRepositorioMemoria(almacen, usuarioId)` | `almacen: AlmacenMemoria` y `usuarioId: string \| null` (`null` es un visitante) | `RepositorioTiendas` sobre ese almacén | Ninguno |

### Almacén en memoria · `lib/repositorio/memoria.ts`

Guarda los datos del modo demostración en el proceso del servidor; se pierden al reiniciarlo. No aplica permisos: eso lo hace el repositorio.

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `almacenDemo()` | Nada | El único `AlmacenMemoria` del proceso, con las cuentas y la tienda de ejemplo | Ninguno |
| `crearTienda(usuarioId, nombre, slug)` | Tres `string` | `{ id, nombre, slug }` de la tienda nueva; la persona queda como `duena` | `null` si el identificador ya existe; no crea nada |
| `tiendaPorSlug(slug)` | `slug: string` | `{ id, nombre, slug }` | `null` si no existe |
| `tiendasDe(usuarioId)` | `usuarioId: string` | `TiendaConRol[]`, en el orden en que la persona se unió | `[]` si no es miembro de ninguna |
| `agregarMiembro(tiendaId, usuarioId, rol)` | Dos `string` y un `Rol` | Nada. Agrega a la persona o le cambia el rol. Hoy solo lo usan las pruebas | Ninguno; no comprueba que la tienda o la persona existan |

### Sesión y rutas · `lib/auth/`

Piezas de H-01 que H-02 usa o amplió. El registro, el inicio de sesión y el proxy están completos en [`H-01-registro-e-inicio-de-sesion.md`](H-01-registro-e-inicio-de-sesion.md).

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `usuarioActual()` | Nada. Lee la cookie de sesión. Solo servidor | `{ id, correo }` de la persona con sesión | `null` si no hay sesión, si la cookie no es válida o si el modo no tiene inicio de sesión. Lanza si la configuración del entorno es inválida |
| `esRutaProtegida(ruta)` | `ruta: string`, sin parámetros de consulta | `true` para `/cuenta`, `/tienda/nueva`, lo que cuelgue de ellas y `/tienda/<identificador>/panel` con lo que cuelgue; `false` para el resto, incluida la página pública | Ninguno |
| `rutaDeLogin(origen)` | `origen: string`, la ruta a la que iba la persona | `"/login?siguiente=<origen codificado>"` | Ninguno |
| `conLimite(tarea, ms)` | `tarea: () => Promise<T>` y `ms?: number` (por defecto, 10 000) | Lo que devuelva la tarea | Lanza un error si la tarea no termina en `ms` milisegundos, o el error de la propia tarea |

### Acción de servidor y páginas · `app/tienda/`

| Pieza | Recibe | Devuelve | Errores |
|---|---|---|---|
| `accionCrearTienda(previo, formulario)` | El estado anterior del formulario y un `FormData` con `nombre` y `slug` | No devuelve si todo sale bien: redirige al panel | Sin sesión: redirige a `/login?siguiente=%2Ftienda%2Fnueva` · Error de `crearTienda`: lo devuelve como estado del formulario · Configuración inválida o excepción: `{ ok: false, mensaje: "No pudimos completar la operación. Inténtalo de nuevo." }` |
| Página `/tienda/nueva` | Nada | El formulario de crear tienda | Sin sesión: redirige a iniciar sesión · Ya es dueña: redirige a su panel · Modo Supabase: formulario deshabilitado con el aviso |
| Página `/tienda/[slug]` | `slug` de la dirección | El nombre de la tienda y, con rol de panel, el enlace «Ir al panel» | 404 si la tienda no existe o el modo no tiene repositorio |
| Página `/tienda/[slug]/panel` | `slug` de la dirección | El nombre, el rol de la persona y la dirección pública | Sin sesión: redirige a iniciar sesión · 404 si no es miembro, es `cliente` o la tienda no existe |

## 4. Lo que este documento no cubre

- **Supabase.** El repositorio de Supabase no existe todavía; lo que falta está en [`pendientes-base-de-datos.md`](../pendientes-base-de-datos.md).
- **Huecos de las pruebas.** Qué partes de este flujo no tienen prueba que las demuestre está en [`revisiones/revision-tests-H-02.md`](../revisiones/revision-tests-H-02.md).
