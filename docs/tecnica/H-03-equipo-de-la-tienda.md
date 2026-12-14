# H-03 · Equipo de la tienda: flujo y funciones

Documentación técnica de la historia H-03 tal como está implementada hoy, en modo demostración (datos en memoria). El contrato de negocio está en [`specs/H-03.md`](../../specs/H-03.md); aquí se explica cómo viaja una petición por el código y qué recibe y devuelve cada función. La sesión y las rutas vienen de [H-01](H-01-registro-e-inicio-de-sesion.md); la tienda y su panel, de [H-02](H-02-crear-tienda.md).

La pantalla es `/tienda/<identificador>/panel/equipo`. La gestionan la dueña y administración (`duena` y `admin`).

## 1. Flujo: abrir la pantalla del equipo

```mermaid
flowchart TD
    A["Petición a<br/>/tienda/identificador/panel/equipo"] --> B{"proxy.ts<br/>¿hay cookie de sesión?"}
    B -- No --> L["Redirige a /login?siguiente=..."]
    B -- Sí --> C{"usuarioActual()<br/>¿la sesión es válida?"}
    C -- No --> L
    C -- Sí --> D{"repositorio.miembros(slug)<br/>¿gestiona el equipo?"}
    D -- "No: otro rol, otra tienda<br/>o la tienda no existe" --> N["No encontrada (404)"]
    D -- Sí --> E["Lista del equipo, con la dueña primero"]
    E --> F{"¿La dirección trae<br/>?aviso=clave?"}
    F -- "Sí y la clave existe" --> G["Muestra el aviso<br/>mensajeDeAviso(clave)"]
    F -- No --> H["Sin aviso"]
```

La fila de la dueña no tiene controles. Las demás tienen un selector de rol con su botón «Cambiar» y un botón «Quitar».

## 2. Flujo: agregar a una persona

```mermaid
flowchart TD
    A["Formulario Agregar<br/>correo y rol"] --> B["accionAgregarMiembro<br/>acciones.ts"]
    B --> C{"usuarioActual()<br/>¿la sesión es válida?"}
    C -- No --> L["Redirige a /login?siguiente=..."]
    C -- Sí --> D["agregarMiembro(entrada, deps)<br/>lib/tiendas/servicio-equipo.ts"]
    D --> E{"esquemaAgregarMiembro<br/>¿correo y rol válidos?"}
    E -- No --> X1["Error en el campo<br/>correo o rol"]
    E -- Sí --> F{"repositorio.agregarMiembro()"}
    F -- "Sin permiso" --> X2["Aviso: No tienes permiso para<br/>gestionar el equipo de esta tienda"]
    F -- "El correo no tiene cuenta" --> X3["Error en el correo:<br/>Esa persona no está registrada"]
    F -- "Ya es miembro" --> X4["Error en el correo:<br/>Esa persona ya es miembro de la tienda"]
    F -- "Falla o tarda más de 10 s" --> X5["Aviso: No pudimos completar<br/>la operación. Inténtalo de nuevo."]
    F -- "Sin sesión" --> L
    F -- Agregada --> K["La lista se vuelve a cargar<br/>con la persona nueva"]
    X1 --> R["El formulario vuelve con el error<br/>y conserva el correo y el rol"]
    X2 --> R
    X3 --> R
    X4 --> R
    X5 --> R
```

## 3. Flujo: cambiar un rol o quitar a alguien

Los dos botones de cada fila siguen el mismo camino. A diferencia de agregar, el resultado no vuelve a un formulario: la acción redirige a la pantalla del equipo y, si algo falló, lleva la clave del aviso en la dirección.

```mermaid
flowchart TD
    A["Botón Cambiar o Quitar<br/>de una fila"] --> B["accionCambiarRol / accionQuitarMiembro"]
    B --> C{"usuarioActual()<br/>¿la sesión es válida?"}
    C -- No --> L["Redirige a /login?siguiente=..."]
    C -- Sí --> D["cambiarRol / quitarMiembro<br/>lib/tiendas/servicio-equipo.ts"]
    D --> E{"¿Datos válidos?"}
    E -- "Falta la persona" --> M["aviso=miembro"]
    E -- "Rol que no existe" --> O["aviso=rol"]
    E -- Sí --> F{"repositorio.cambiarRol()<br/>o quitarMiembro()"}
    F -- "Sin permiso" --> P["aviso=fallo, pero la pantalla<br/>responde No encontrada (404)"]
    F -- "No es miembro" --> M
    F -- "Es la dueña" --> Q["aviso=duena"]
    F -- "Falla o tarda más de 10 s" --> S["aviso=fallo"]
    F -- Hecho --> K["Redirige a la pantalla del equipo,<br/>con la lista actualizada"]
    M --> T["Redirige a .../equipo?aviso=clave<br/>y la pantalla muestra el texto"]
    O --> T
    Q --> T
    S --> T
```

Quien no gestiona el equipo y envía «Cambiar» o «Quitar» (por ejemplo, porque le cambiaron el rol con la pantalla abierta) termina en «no encontrada»: la acción redirige a la pantalla del equipo, y esa pantalla ya no le corresponde. Es la regla 4 de la spec.

## 4. Funciones: qué reciben, qué devuelven y sus errores

Ninguna de estas funciones lanza errores, salvo donde se indica en negrita: los problemas vuelven como resultado.

### Reglas y validación · `lib/tiendas/equipo.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `gestionaEquipo(rol)` | `rol: Rol` | `true` para `duena` y `admin`; `false` para `vendedor` y `cliente` | Ninguno |
| `esquemaAgregarMiembro.safeParse(datos)` | `{ correo: unknown, rol: unknown }` | Si es válido: `{ correo, rol }`, con el correo sin espacios en los extremos y en minúsculas | Mensajes de la tabla siguiente |
| `esquemaCambiarRol.safeParse(datos)` | `{ usuarioId: unknown, rol: unknown }` | Si es válido: `{ usuarioId, rol }` | Inválido si falta `usuarioId` o el rol no es asignable |

Constantes: `ROLES_ASIGNABLES` (`admin`, `vendedor`, `cliente`; `duena` no se asigna) y `ROLES_DE_EQUIPO` (`duena`, `admin`).

| Campo | Caso | Mensaje |
|---|---|---|
| `correo` | Vacío | «Escribe tu correo» |
| `correo` | Mal formado | «Escribe un correo válido, por ejemplo nombre@dominio.com» |
| `rol` | Vacío, `duena` o un valor que no existe | «Elige un rol válido» |

### Servicio · `lib/tiendas/servicio-equipo.ts`

Las tres funciones reciben además `deps: { repositorio, limiteMs? }`. El límite de espera es de 10 segundos por defecto.

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `agregarMiembro(entrada, deps)` | `{ slug, correo, rol }` | `{ ok: true }` | Ver la tabla siguiente. Con error, devuelve también `valores: { correo, rol }` para rellenar el formulario |
| `cambiarRol(entrada, deps)` | `{ slug, usuarioId, rol }` | `{ ok: true }` | Ver la tabla siguiente. Sin `usuarioId`: «Esa persona no es miembro de la tienda». Rol inválido: «Elige un rol válido». En ambos casos no llama al repositorio |
| `quitarMiembro(entrada, deps)` | `{ slug, usuarioId }` | `{ ok: true }` | Ver la tabla siguiente. Sin `usuarioId`: «Esa persona no es miembro de la tienda», sin llamar al repositorio |

| Lo que responde el repositorio | Resultado del servicio |
|---|---|
| `sin_sesion` | `{ ok: false, sinSesion: true }` |
| `sin_permiso` | `mensaje`: «No tienes permiso para gestionar el equipo de esta tienda» |
| `no_registrada` (solo al agregar) | `errores.correo`: «Esa persona no está registrada. Pídele que cree su cuenta primero.» |
| `ya_es_miembro` (solo al agregar) | `errores.correo`: «Esa persona ya es miembro de la tienda.» |
| `no_es_miembro` | `mensaje`: «Esa persona no es miembro de la tienda» |
| `es_duena` | `mensaje`: «La dueña de la tienda no se puede quitar ni cambiar de rol» |
| `fallo`, un error lanzado o más de 10 segundos sin respuesta | `mensaje`: «No pudimos completar la operación. Inténtalo de nuevo.», sin detalle técnico |
| No hay repositorio (modo Supabase, limitación temporal) | El mismo mensaje de fallo |

### Avisos · `lib/tiendas/avisos-equipo.ts`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `claveDeAviso(mensaje)` | El `mensaje` de un resultado del servicio, o `undefined` | La clave que viaja en la dirección: `duena`, `miembro`, `rol` o `fallo` | Un mensaje que no reconoce se trata como `fallo` |
| `mensajeDeAviso(clave)` | Lo que llegó en `?aviso=`, de cualquier tipo | El texto del aviso | `undefined` si la clave no existe: la pantalla no muestra nada |

La dirección nunca lleva el texto del aviso, solo la clave. Así nadie puede armar un enlace que haga a la pantalla mostrar un mensaje escrito por él.

### Repositorio del equipo · `lib/tiendas/tipos.ts` y `lib/repositorio/tiendas-memoria.ts`

`RepositorioEquipo` es el contrato; `crearRepositorioMemoria(almacen, usuarioId)` lo cumple en modo demostración y actúa siempre en nombre de la persona con sesión.

| Función | Recibe | Devuelve | Errores (campo `motivo`) |
|---|---|---|---|
| `miembros(slug)` | Identificador de la tienda | `Miembro[]` (`usuarioId`, `correo`, `rol`), con la dueña primero y el resto en el orden en que se unieron | `null` si la persona no gestiona esa tienda, no tiene sesión o la tienda no existe |
| `agregarMiembro(slug, correo, rol)` | Correo ya normalizado y un rol asignable | `{ ok: true }` | `sin_sesion`, `sin_permiso`, `no_registrada`, `ya_es_miembro` |
| `cambiarRol(slug, usuarioId, rol)` | La persona a cambiar y su rol nuevo | `{ ok: true }` | `sin_sesion`, `sin_permiso`, `no_es_miembro`, `es_duena` |
| `quitarMiembro(slug, usuarioId)` | La persona a quitar | `{ ok: true }`. La cuenta de la persona se conserva | `sin_sesion`, `sin_permiso`, `no_es_miembro`, `es_duena` |

Los permisos se comprueban en este orden: sesión, después si la persona gestiona esa tienda, y al final el dato concreto. Por eso quien no tiene permiso nunca llega a saber si un correo está registrado.

### Almacén en memoria · `lib/repositorio/memoria.ts`

Métodos que H-03 sumó a `AlmacenMemoria`. No aplican permisos: eso lo hace el repositorio.

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `usuarioPorCorreo(correo)` | Correo | La cuenta (`id`, `correo`) | `null` si no existe |
| `rolEn(tiendaId, usuarioId)` | Tienda y persona | El rol de la persona en la tienda | `null` si no es miembro |
| `miembrosDe(tiendaId)` | Tienda | Los miembros, en el orden en que se unieron | Lista vacía si no hay |
| `agregarMiembro(tiendaId, usuarioId, rol)` | Tienda, persona y rol | Nada. Si ya era miembro, le cambia el rol | Ninguno |
| `quitarMiembro(tiendaId, usuarioId)` | Tienda y persona | Nada | Ninguno |

### Acciones de servidor y pantalla · `app/tienda/[slug]/panel/equipo/`

| Función | Recibe | Devuelve | Errores |
|---|---|---|---|
| `accionAgregarMiembro(previo, formulario)` | `slug`, `correo` y `rol` del formulario | `null` si se agregó, y la lista se vuelve a cargar | El resultado de error del servicio, que el formulario muestra. Sin sesión: redirige a `/login?siguiente=...` |
| `accionCambiarRol(formulario)` | `slug`, `usuarioId` y `rol` | Nada: redirige a la pantalla del equipo | Redirige con `?aviso=<clave>`. Sin sesión: redirige a `/login?siguiente=...` |
| `accionQuitarMiembro(formulario)` | `slug` y `usuarioId` | Nada: redirige a la pantalla del equipo | Igual que la anterior |
| `page.tsx` | `slug` de la ruta y `aviso` de la dirección | La lista y el formulario | Sin sesión: redirige a iniciar sesión. Sin permiso: «no encontrada» |

Las tres acciones comprueban la sesión y nunca dejan salir un error con detalle técnico: cualquier error inesperado se convierte en el mensaje de fallo.

`proxy.ts` cambió con esta historia: ya no redirige los envíos de formulario (acciones de servidor) sin cookie de sesión, porque esa redirección rompía la respuesta en el navegador. La acción es la que envía a iniciar sesión.

## 5. Lo que este documento no cubre

- **Supabase.** No hay repositorio de Supabase para el equipo; con `DATOS_MODO=supabase` las tres operaciones responden con el mensaje de fallo. Lo que falta está en [`docs/pendientes-base-de-datos.md`](../pendientes-base-de-datos.md).
- **Lo que quedó sin decidir en la revisión de pruebas.** El hallazgo T5 de [`docs/revisiones/revision-tests-H-03.md`](../revisiones/revision-tests-H-03.md).
