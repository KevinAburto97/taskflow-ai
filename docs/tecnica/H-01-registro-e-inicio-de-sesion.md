# H-01 · Registro e inicio de sesión: flujo y funciones

Documentación técnica de la historia H-01 tal como está implementada hoy. El contrato de negocio está en [`specs/H-01.md`](../../specs/H-01.md); aquí se explica cómo viaja una petición por el código y qué recibe y devuelve cada función.

La autenticación tiene tres modos, que decide `modoDeAutenticacion`:

| Modo | Cuándo | Dónde viven las cuentas |
|---|---|---|
| `demo` | `DATOS_MODO=memoria` en desarrollo y pruebas | En la memoria del servidor; se pierden al reiniciarlo |
| `supabase` | `DATOS_MODO=supabase` | En Supabase Auth |
| `ninguno` | `DATOS_MODO=memoria` en producción | No hay inicio de sesión |

Hasta hoy solo el modo `demo` se ha probado de punta a punta.

## 1. Flujo: registrarse o iniciar sesión

Los dos formularios siguen el mismo camino; cambia el esquema de validación y la llamada al cliente.

```mermaid
flowchart TD
    A["Persona envía el formulario<br/>/registro o /login"] --> B["accionRegistrar o accionIniciarSesion<br/>app/(auth)/acciones.ts"]
    B --> C{"¿Se puede leer<br/>la configuración?"}
    C -- No --> X5["Aviso: No pudimos completar<br/>la operación. Inténtalo de nuevo."]
    C -- Sí --> D["registrar o iniciarSesion<br/>lib/auth/servicio.ts"]
    D --> E{"¿Hay autenticación<br/>en este modo?"}
    E -- "No (modo ninguno)" --> X1["Aviso: El inicio de sesión<br/>necesita DATOS_MODO=supabase"]
    E -- Sí --> F{"Esquema Zod<br/>normaliza y valida"}
    F -- Inválido --> X2["Error en el campo<br/>correo o contraseña"]
    F -- Válido --> G["clienteAuth()<br/>Supabase o demostración"]
    G --> H{"signUp o<br/>signInWithPassword"}
    H -- "Correo ya registrado<br/>(solo registro)" --> X3["Aviso: No pudimos completar el registro.<br/>Si ya tienes una cuenta, inicia sesión."]
    H -- "Credenciales incorrectas<br/>(solo inicio de sesión)" --> X4["Aviso: Correo o contraseña incorrectos"]
    H -- "Límite de intentos (429)" --> X6["Aviso: Demasiados intentos.<br/>Espera unos minutos..."]
    H -- "Otro error, sin sesión<br/>o más de 10 s" --> X5
    H -- "Sesión creada" --> I["destinoSeguro(siguiente)"]
    I --> J["Redirige a la ruta de origen<br/>o a /"]
    X1 --> R["El formulario vuelve con el aviso y el correo.<br/>La contraseña nunca vuelve."]
    X2 --> R
    X3 --> R
    X4 --> R
    X5 --> R
    X6 --> R
```

## 2. Flujo: abrir una ruta protegida

`proxy.ts` se ejecuta antes de cada ruta; la página protegida vuelve a comprobar la sesión por su cuenta.

```mermaid
flowchart TD
    P["Petición a cualquier ruta"] --> Q["proxy.ts"]
    Q --> M{"Modo de<br/>autenticación"}
    M -- supabase --> S1["renovarSesion()<br/>valida el token contra Supabase"]
    M -- demo --> S2["¿Existe la cookie<br/>tf_sesion_demo?"]
    M -- "ninguno, o falla<br/>la configuración" --> S3["Sin sesión"]
    S1 --> T{"¿Ruta protegida<br/>y sin sesión?"}
    S2 --> T
    S3 --> T
    T -- Sí --> L["Redirige a<br/>/login?siguiente=ruta codificada"]
    T -- No --> U["La petición sigue<br/>hacia la página"]
    U --> V{"Página protegida:<br/>usuarioActual()"}
    V -- "null (cookie inválida<br/>o sesión vencida)" --> L
    V -- "Persona con sesión" --> W["Muestra la página"]
```

En modo `demo` el proxy solo mira que la cookie exista; que sea auténtica lo decide la página con `usuarioActual()`. Por eso una cookie inventada pasa el proxy y es rechazada por la página.

## 3. Flujo: cerrar sesión

```mermaid
flowchart TD
    A["Botón Cerrar sesión<br/>en /cuenta"] --> B["accionCerrarSesion"]
    B --> C["cerrarSesion(deps)"]
    C --> D{"signOut()"}
    D -- "Correcto" --> E["Redirige a /"]
    D -- "Error o más de 10 s" --> F["Redirige a /cuenta?error=cierre<br/>y muestra el aviso de fallo"]
```

## 4. Funciones: qué reciben, qué devuelven y sus errores

Las funciones del servicio nunca lanzan errores hacia quien las llama: los problemas se devuelven como un resultado con `ok: false`.

### Validación · `lib/auth/esquemas.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `esquemaRegistro.safeParse(datos)` | `{ correo: unknown, contrasena: unknown }`. Un campo ausente se trata como vacío | `{ success: true, data: { correo, contrasena } }`, con el correo sin espacios en los extremos y en minúsculas | `{ success: false, error }` con un mensaje por campo; ver la tabla siguiente |
| `esquemaInicioSesion.safeParse(datos)` | Lo mismo | Lo mismo. No aplica la regla de formato de la contraseña: solo que no esté vacía | `{ success: false, error }` |

Mensajes de validación:

| Campo | Situación | Mensaje |
|---|---|---|
| `correo` | Vacío o solo espacios | «Escribe tu correo» |
| `correo` | Más de 254 caracteres | «El correo es demasiado largo» |
| `correo` | Mal formado (`juan@`, `juan.com`) | «Escribe un correo válido, por ejemplo nombre@dominio.com» |
| `contrasena` | Vacía, en el registro | «Escribe una contraseña» |
| `contrasena` | Vacía, al iniciar sesión | «Escribe tu contraseña» |
| `contrasena` | En el registro: menos de 8 o más de 72 caracteres, sin letra, sin número o más de 72 bytes | «Usa entre 8 y 72 caracteres, con al menos una letra y un número» |

### Servicio · `lib/auth/servicio.ts`

Las tres funciones reciben `deps: { disponible: boolean, obtenerCliente: () => Promise<ClienteAuth>, limiteMs?: number }`. `disponible` es `false` en el modo `ninguno`; `limiteMs` es la espera máxima y por defecto vale 10 000.

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `registrar(entrada, deps)` | `entrada: { correo: unknown, contrasena: unknown, siguiente?: string \| null }` | `{ ok: true, destino }`: la ruta de origen si es interna, o `/` | Ver la tabla siguiente |
| `iniciarSesion(entrada, deps)` | Lo mismo | `{ ok: true, destino }` | Ver la tabla siguiente |
| `cerrarSesion(deps)` | Solo `deps` | `{ ok: true, destino: "/" }`. En el modo `ninguno` devuelve lo mismo sin llamar al cliente | `{ ok: false, mensaje: "No pudimos completar la operación. Inténtalo de nuevo." }` si el cliente falla o no responde a tiempo |
| `conLimite(tarea, ms)` | `tarea: () => Promise<T>` y `ms?: number` (por defecto, 10 000) | Lo que devuelva la tarea | **Lanza** si la tarea no termina en `ms` milisegundos, o el error de la propia tarea |

Resultados de error de `registrar` e `iniciarSesion`. Todos incluyen `correo`, lo que la persona escribió sin espacios en los extremos, para rellenar el formulario; la contraseña nunca se devuelve:

| Situación | Aplica a | Resultado |
|---|---|---|
| `deps.disponible` es `false` | Ambas | `{ ok: false, mensaje: "El inicio de sesión necesita DATOS_MODO=supabase", correo }` |
| Datos inválidos | Ambas | `{ ok: false, errores: { correo?, contrasena? }, correo }`. No se llama al cliente |
| Correo ya registrado (códigos `user_already_exists` o `email_exists`) | Registro | `{ ok: false, mensaje: "No pudimos completar el registro. Si ya tienes una cuenta, inicia sesión.", correo }` |
| Credenciales incorrectas (código `invalid_credentials`) | Inicio de sesión | `{ ok: false, mensaje: "Correo o contraseña incorrectos", correo }`. El mismo mensaje si el correo no existe |
| Límite de intentos (estado 429 o código `over_…_rate_limit`) | Ambas | `{ ok: false, mensaje: "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.", correo }` |
| Otro error del cliente, respuesta sin sesión, excepción o más de 10 segundos | Ambas | `{ ok: false, mensaje: "No pudimos completar la operación. Inténtalo de nuevo.", correo }`, sin detalle técnico |

### Rutas · `lib/auth/rutas.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `esRutaProtegida(ruta)` | `ruta: string`, sin parámetros de consulta | `true` para `/cuenta`, `/tienda/nueva`, lo que cuelgue de ellas y la zona de panel de una tienda (H-02); `false` para el resto | Ninguno |
| `rutaDeLogin(origen)` | `origen: string`, la ruta a la que iba la persona | `"/login?siguiente=<origen codificado>"` | Ninguno |
| `destinoSeguro(siguiente)` | `string`, `null` o `undefined` | El mismo valor si es una ruta interna: empieza con `/`, no con `//`, y no tiene barras invertidas ni caracteres de control | Devuelve `"/"` para cualquier otro valor; nunca falla |

### Modo y sesión · `lib/auth/modo.ts` y `lib/auth/sesion.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `modoDeAutenticacion(datosModo, nodeEnv)` | `"memoria"` o `"supabase"`, y el valor de `NODE_ENV` | `"supabase"`, `"demo"` o `"ninguno"` | Ninguno. Función pura |
| `modoActual()` | Nada. Lee el entorno. Solo servidor | El modo del entorno actual | **Lanza** si la configuración del entorno es inválida |
| `clienteAuth()` | Nada. Solo servidor | El cliente de Supabase o el de demostración, según el modo | **Lanza** en modo `supabase` si faltan la dirección o la clave publicable |
| `usuarioActual()` | Nada. Lee la cookie de sesión. Solo servidor | `{ id, correo }` de la persona con sesión | `null` si no hay sesión, si la cookie no es válida o si el modo es `ninguno`. **Lanza** si la configuración es inválida |

### Cliente de demostración · `lib/auth/cliente-memoria.ts`

Tiene la misma forma que el cliente de Supabase y responde con los mismos códigos de error, para que el servicio no distinga cuál usa.

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `crearClienteMemoria(almacen, cookies)` | El almacén en memoria y un acceso a las cookies (`get`, `set`, `delete`) | Un `ClienteAuth` con `signUp`, `signInWithPassword` y `signOut` | Ninguno |
| `auth.signUp({ email, password })` | Correo y contraseña ya validados | `{ data: { session }, error: null }`. Crea la cuenta, cierra la sesión anterior del navegador y guarda la cookie nueva | `{ data: { session: null }, error: { code: "user_already_exists", status: 422 } }` si el correo ya tiene cuenta |
| `auth.signInWithPassword({ email, password })` | Correo y contraseña | `{ data: { session }, error: null }`. Cierra la sesión anterior y guarda la cookie nueva | `{ data: { session: null }, error: { code: "invalid_credentials", status: 400 } }` si el correo no existe o la contraseña no coincide |
| `auth.signOut()` | Nada | `{ error: null }`. Borra la sesión del almacén y la cookie | Ninguno |
| `usuarioDeCookies(almacen, cookies)` | El almacén y el acceso a las cookies | `{ id, correo }` | `null` si no hay cookie o el almacén no reconoce la sesión |

### Almacén en memoria · `lib/repositorio/memoria.ts`

La parte de cuentas y sesiones. La parte de tiendas está en [`H-02-crear-tienda.md`](H-02-crear-tienda.md).

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `crearUsuario(correo, contrasena)` | Dos `string` | `{ id, correo }`. Guarda la contraseña con hash y sal, nunca en claro | `null` si el correo ya tiene cuenta |
| `verificar(correo, contrasena)` | Dos `string` | `{ id, correo }` si la contraseña coincide | `null` si el correo no existe o la contraseña no coincide |
| `abrirSesion(usuarioId)` | `usuarioId: string` | Un identificador aleatorio de sesión: el valor de la cookie | Ninguno |
| `usuarioDeSesion(sesion)` | `string` o `undefined` | `{ id, correo }` | `null` si la sesión no existe |
| `cerrarSesion(sesion)` | `string` o `undefined` | Nada. La sesión deja de valer | Ninguno; ignora una sesión que no existe |

### Proxy · `proxy.ts` y `lib/supabase/proxy.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `proxy(peticion)` | La petición entrante. Se ejecuta en todas las rutas salvo archivos estáticos, imágenes y `/api/salud` | La respuesta que deja seguir la petición, con las cookies renovadas | Ruta protegida sin sesión: redirección a `/login?siguiente=…`, conservando los parámetros de consulta. Si la configuración es inválida o Supabase no responde, trata a la persona como sin sesión |
| `renovarSesion(peticion, url, clavePublicable)` | La petición y los datos públicos de Supabase | `{ respuesta, haySesion }`. Valida el token contra Supabase Auth y renueva las cookies | **Lanza** si Supabase no responde; `proxy` lo captura |

### Acciones de servidor y páginas · `app/(auth)/` y `app/cuenta/`

| Pieza | Recibe | Devuelve | Errores |
|---|---|---|---|
| `accionRegistrar(previo, formulario)` | El estado anterior y un `FormData` con `correo`, `contrasena` y `siguiente` | No devuelve si todo sale bien: redirige al destino | El resultado de error de `registrar`, como estado del formulario. Configuración inválida: el aviso de fallo |
| `accionIniciarSesion(previo, formulario)` | Lo mismo | Redirige al destino | El resultado de error de `iniciarSesion`. Configuración inválida: el aviso de fallo |
| `accionCerrarSesion()` | Nada | Redirige a `/` | Si el cierre falla, redirige a `/cuenta?error=cierre` |
| Páginas `/registro` y `/login` | `siguiente` en la dirección | El formulario; en modo `demo`, además el aviso con las cuentas de ejemplo | Modo `ninguno`: formulario deshabilitado con el aviso. Un `siguiente` externo se ignora |
| Página `/cuenta` | `error` en la dirección | El correo de la sesión y el botón «Cerrar sesión» | Sin sesión válida: redirige a `/login?siguiente=%2Fcuenta` |

## 5. Lo que este documento no cubre

- **Supabase Auth real.** Los códigos de error que el servicio traduce (`user_already_exists`, `invalid_credentials`, 429) se probaron con un cliente falso y con el de demostración, no contra Supabase. Está anotado en [`pendientes-base-de-datos.md`](../pendientes-base-de-datos.md).
- **Tiendas, roles y panel.** Están en [`H-02-crear-tienda.md`](H-02-crear-tienda.md).
