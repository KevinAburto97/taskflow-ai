# Backlog · TaskFlow AI

> Corresponde al PRD versión 0.2 (`docs/PRD.md`). Cada historia se convierte en una spec `specs/H-XX.md` antes de escribir código.

Prioridad: **alta** (sin esto no hay piloto), **media** (entra al piloto si alcanza el tiempo), **baja** (después del piloto).

Los criterios de cada historia van numerados (C1, C2…) para citarlos en la spec y en el PR. Los marcados **(error)** cubren lo que sale mal: dato inválido, sin sesión, sin permiso, otra tienda o una dependencia que falla. En un error, el Then dice qué ve la persona y qué es lo que no cambia.

## Resumen

| Historia | Título | Épica | Prioridad | Depende de |
|---|---|---|---|---|
| H-01 | Registro e inicio de sesión | E1 | alta | — |
| H-02 | Crear mi tienda | E1 | alta | H-01 |
| H-03 | Agregar miembros y asignar roles | E1 | media | H-02 |
| H-04 | Gestionar productos | E2 | alta | H-02 |
| H-05 | Catálogo público con búsqueda | E2 | alta | H-04 |
| H-06 | Calculadora de cantidad | E2 | baja | H-05 |
| H-07 | Carrito | E3 | alta | H-05 |
| H-08 | Crear pedido con despacho o retiro | E3 | alta | H-01, H-07 |
| H-09 | Pedido de empresa con transferencia | E3 | media | H-08 |
| H-10 | Gestionar pedidos de la tienda | E3 | alta | H-08 |
| H-11 | Seguimiento del pedido | E3 | media | H-10, H-22 |
| H-12 | Indexar fichas técnicas | E4 | alta | H-04 |
| H-13 | Dudas técnicas con cita | E4 | alta | H-12 |
| H-14 | Botón de inicio según la sesión | E1 | media | H-01, H-02 |
| H-15 | Precio y stock reales en el chat | E4 | alta | H-04, H-13 |
| H-16 | Carrito asistido desde una lista | E4 | media | H-07, H-15 |
| H-17 | Derivación a una persona desde el chat | E4 | alta | H-13, H-26 |
| H-18 | Estado del pedido en el chat | E4 | media | H-11, H-15 |
| H-19 | Evals del agente | E5 | media | H-13, H-15, H-17 |
| H-20 | Cuota del modelo agotada | E5 | media | H-13 |
| H-21 | Equipos con opción de alquiler | E2 | alta | H-04, H-26 |
| H-22 | Tiempo estimado de entrega a obra | E3 | alta | H-05, H-08 |
| H-23 | Cotización desde el carrito | E3 | alta | H-07 |
| H-24 | Alquiler y tiempo de entrega en el chat | E4 | alta | H-15, H-17, H-21, H-22 |
| H-25 | Cotización asistida en el chat | E4 | media | H-16, H-17, H-23 |
| H-26 | Bandeja de derivaciones | E4 | alta | H-02 |

Orden sugerido: H-01 → H-02 → H-04 → H-05 → H-26 → H-21 → H-07 → H-08 → H-22 → H-23 → H-10 → H-12 → H-13 → H-15 → H-17 → H-24, y luego las de prioridad media.

---

## E1 · Tiendas y acceso

### H-01 · Registro e inicio de sesión
Como visitante, quiero crear una cuenta e iniciar sesión, para comprar o administrar mi tienda. Spec: `specs/H-01.md`.
Prioridad: alta · Depende de: —

- **C1** · **Given** un visitante sin cuenta, **When** se registra con un correo válido y una contraseña que cumple la regla, **Then** queda con sesión iniciada y llega a `/`.
- **C2** · **Given** una persona con cuenta y sin sesión, **When** inicia sesión con su correo y su contraseña, **Then** queda con sesión iniciada y llega a `/`.
- **C3** · **Given** una persona con sesión, **When** cierra sesión, **Then** las rutas protegidas la envían a `/login`.
- **C4 (error)** · **Given** una persona con cuenta, **When** ingresa una contraseña incorrecta, o alguien usa un correo sin cuenta, **Then** en ambos casos ve «Correo o contraseña incorrectos» y no inicia sesión.
- **C5 (error)** · **Given** un visitante sin cuenta, **When** se registra con un correo mal formado (por ejemplo «juan@» o «juan.com»), **Then** ve el error en el campo del correo y no se crea la cuenta.
- **C6 (error)** · **Given** un visitante sin cuenta, **When** se registra con una contraseña de menos de 8 caracteres o sin al menos una letra y un número, **Then** ve un mensaje con la regla de la contraseña y no se crea la cuenta.
- **C7 (error)** · **Given** un correo que ya tiene cuenta, **When** alguien intenta registrarse con él, **Then** no se crea una segunda cuenta y ve un mensaje de que no se pudo completar el registro.
- **C8 (error)** · **Given** el formulario de registro o de inicio de sesión, **When** se envía con el correo o la contraseña vacíos, **Then** se indica qué campo falta y no se llama al servicio de autenticación.
- **C9 (error)** · **Given** un visitante sin sesión, **When** abre una ruta protegida por su URL, **Then** es enviado a `/login` y, al iniciar sesión, vuelve a esa ruta.
- **C10 (error)** · **Given** un enlace a `/login` o a `/registro` que pide redirigir a otro sitio, **When** la persona inicia sesión o se registra, **Then** llega a `/` y no al otro sitio.
- **C11 (error)** · **Given** que el servicio de autenticación falla o no responde en 10 segundos, **When** la persona se registra o inicia sesión, **Then** ve un mensaje para reintentar, sin detalle técnico, y no queda con sesión.
- **C12 (error)** · **Given** la aplicación en modo `memoria` desplegada en producción, **When** alguien abre el registro o el inicio de sesión, **Then** ve que esa función necesita Supabase y el formulario no se puede enviar.
- **C13 (error)** · **Given** una persona con sesión y el servicio de autenticación caído, **When** cierra sesión, **Then** sigue en su cuenta y ve un mensaje para reintentar.
- **C14 (error)** · **Given** que el servicio responde que se superó el límite de intentos, **When** la persona se registra o inicia sesión, **Then** ve que debe esperar unos minutos y no queda con sesión.
- **C15** · **Given** la aplicación en modo `memoria` en desarrollo (sin Supabase), **When** alguien inicia sesión con una cuenta de ejemplo o registra una nueva, **Then** funciona igual que con Supabase, y las cuentas nuevas duran hasta reiniciar el servidor.
- **C16 (error)** · **Given** el modo demostración y una cookie de sesión inventada o vencida por un reinicio, **When** la persona abre una ruta protegida, **Then** es enviada a `/login`.

### H-02 · Crear mi tienda
Como dueña, quiero crear mi tienda, para tener un espacio propio y aislado. Spec: `specs/H-02.md`.
Prioridad: alta · Depende de: H-01

- **C1** · **Given** una persona con sesión y sin tienda, **When** crea una tienda con nombre e identificador válidos, **Then** la tienda existe, esa persona queda con rol `duena` y llega a `/tienda/<identificador>/panel`.
- **C2** · **Given** una persona con sesión y sin tienda, **When** escribe el identificador `Mi Tienda` o `Ferretería_Ñandú`, **Then** la tienda se crea con `mi-tienda` o `ferreteria-nandu`.
- **C3** · **Given** una tienda creada, **When** un visitante sin sesión abre `/tienda/<identificador>`, **Then** ve el nombre de la tienda sin iniciar sesión; con un identificador que no existe recibe «no encontrada».
- **C4 (error)** · **Given** un identificador que ya usa otra tienda, **When** intenta crear la tienda con él, escrito igual o con mayúsculas y espacios, **Then** ve «Ese identificador ya está en uso. Prueba con otro.» y no se crea nada.
- **C5 (error)** · **Given** dos tiendas de personas distintas, **When** la dueña de una consulta organizaciones o abre el panel de la otra, **Then** solo ve la suya y el panel ajeno responde «no encontrada».
- **C6 (error)** · **Given** un nombre de menos de 2 o más de 80 caracteres, o un identificador que convertido queda con menos de 3 o más de 40, **When** intenta crear la tienda, **Then** ve el error del campo y no se crea nada.
- **C7 (error)** · **Given** el formulario con el nombre o el identificador vacíos, **When** lo envía, **Then** se indica cuál falta y no se crea nada.
- **C8 (error)** · **Given** el identificador `nueva`, **When** intenta crear la tienda, **Then** ve que está reservado y no se crea nada.
- **C9 (error)** · **Given** un visitante sin sesión, **When** abre `/tienda/nueva` o el panel de una tienda, **Then** es enviado a `/login` y al iniciar sesión vuelve a esa ruta.
- **C10 (error)** · **Given** una persona con sesión que es `cliente` de la tienda o no es miembro, **When** abre su panel, **Then** recibe «no encontrada».
- **C11 (error)** · **Given** una persona que ya es `duena` de una tienda, **When** intenta crear otra, **Then** ve «Ya tienes una tienda» y no se crea.
- **C12** · **Given** una persona que es `cliente` de otra tienda y no es dueña de ninguna, **When** crea su tienda, **Then** se crea con normalidad.
- **C13 (error)** · **Given** que el servicio de datos falla o no responde en 10 segundos, **When** crea la tienda, **Then** ve un mensaje para reintentar y no queda nada a medias.
- **C14 (error)** · **Given** la sesión vencida con el formulario abierto, **When** lo envía, **Then** va a `/login` y no se crea nada.
- **C15 (error)** · **Given** un visitante sin sesión, **When** consulta la tabla de organizaciones, **Then** no obtiene filas: solo puede ver una tienda si conoce su identificador.
- **C16** · **Given** el modo demostración, **When** `beto@ejemplo.test` crea una tienda, **Then** entra a su panel; `ana@ejemplo.test` entra al de `tienda-andina` y no al de Beto.

### H-03 · Agregar miembros y asignar roles
Como dueña o admin, quiero agregar a mi equipo con un rol, para repartir el trabajo. Spec: `specs/H-03.md`.
Prioridad: media · Depende de: H-02

- **C1** · **Given** una dueña, **When** agrega a una persona registrada como `vendedor`, **Then** aparece en el equipo con ese rol y entra al panel de la tienda.
- **C2** · **Given** un `admin` de la tienda, **When** agrega a una persona, le cambia el rol o la quita, **Then** la operación se aplica igual que si la hiciera la dueña.
- **C3** · **Given** un `vendedor`, **When** la dueña le cambia el rol a `admin`, **Then** el equipo lo muestra como `admin` y ya puede gestionar el equipo.
- **C4** · **Given** un `vendedor`, **When** la dueña lo quita, **Then** sale del equipo, conserva su cuenta y el panel le responde «no encontrada».
- **C5** · **Given** una tienda con varios miembros, **When** la dueña abre el equipo, **Then** ve el correo y el rol de cada uno, con la dueña primero y sin controles en su fila.
- **C6 (error)** · **Given** un miembro con rol `cliente` o `vendedor`, **When** abre el equipo o intenta agregar, cambiar un rol o quitar, **Then** la pantalla responde «no encontrada» y la operación se rechaza.
- **C7 (error)** · **Given** la dueña de la tienda A, **When** consulta el equipo de la tienda B, **Then** recibe «no encontrada» y no obtiene ningún miembro.
- **C8 (error)** · **Given** una dueña, **When** intenta agregar un correo que no tiene cuenta, **Then** ve que esa persona no está registrada y no se agrega nadie.
- **C9 (error)** · **Given** una persona que ya es miembro de la tienda, **When** la dueña intenta agregarla otra vez, **Then** ve que ya es miembro, no se duplica y su rol no cambia.
- **C10 (error)** · **Given** una tienda con su dueña, **When** la dueña o un `admin` intentan quitarla o cambiarle el rol, **Then** la operación se rechaza y la tienda conserva a su dueña.
- **C11 (error)** · **Given** el formulario de agregar, **When** se envía con el correo vacío o mal formado, o con un rol que no es `admin`, `vendedor` ni `cliente`, **Then** ve el error del campo y no se agrega nadie.
- **C12 (error)** · **Given** un visitante sin sesión o con la sesión vencida, **When** abre el equipo o envía una acción, **Then** va a iniciar sesión y nada cambia.
- **C13 (error)** · **Given** que el servicio de datos falla o no responde a tiempo, **When** agrega, cambia un rol o quita, **Then** ve un mensaje para reintentar y el equipo queda como estaba.
- **C14 (error)** · **Given** una acción sobre alguien que no es miembro de la tienda, **When** se envía, **Then** se rechaza y nada cambia.
- **C15** · **Given** una persona agregada como `vendedor` de una tienda, **When** abre `/tienda/nueva`, **Then** puede crear su propia tienda.
- **C16** · **Given** un `admin` de la tienda, **When** se quita a sí mismo del equipo, **Then** deja de ser miembro y el panel le responde «no encontrada»; su cuenta sigue existiendo.

### H-14 · Botón de inicio según la sesión
Como visitante o usuario, quiero un botón principal en la página de inicio que me lleve a donde corresponde, para no buscar cómo entrar. Spec existente: `specs/H-14.md`.
Prioridad: media · Depende de: H-01, H-02

- **C1** · **Given** un visitante sin sesión, **When** abre `/`, **Then** el botón dice «Iniciar sesión» y lleva a `/login`.
- **C2** · **Given** una persona con sesión y sin tienda, **When** abre `/`, **Then** el botón dice «Crear mi tienda» y lleva a `/tienda/nueva`.
- **C3** · **Given** una persona con sesión y al menos una tienda, **When** abre `/`, **Then** el botón dice «Ir a mi tienda» y lleva a la tienda de la que es miembro.
- **C4 (error)** · **Given** una persona con la sesión vencida, **When** abre `/`, **Then** se la trata como visitante: el botón dice «Iniciar sesión» y la página no muestra un error.

## E2 · Catálogo

### H-04 · Gestionar productos
Como dueña o admin, quiero crear y editar productos con su unidad de despacho, precio y stock, para que la web y el agente usen el mismo dato.
Prioridad: alta · Depende de: H-02

- **C1** · **Given** una admin, **When** crea un producto con nombre, categoría, precio mayor que cero, stock y unidad de despacho (unidad, caja, bolsa, galón, metro o varilla), **Then** el producto aparece en el catálogo de su tienda.
- **C2** · **Given** un producto que se vende por caja y cubre área, **When** la admin guarda el rendimiento (m² por caja), **Then** ese valor queda disponible para la calculadora.
- **C3 (error)** · **Given** un precio negativo o una unidad de despacho que no está en la lista, **When** intenta guardar, **Then** ve el error del campo y no se guarda.
- **C4 (error)** · **Given** un miembro con rol `cliente` o `vendedor`, **When** intenta crear o editar un producto, **Then** la operación se rechaza.
- **C5 (error)** · **Given** un nombre vacío o un stock negativo o decimal, **When** la admin intenta guardar, **Then** ve el error del campo y no se guarda.
- **C6 (error)** · **Given** una admin de la tienda B, **When** intenta editar un producto de la tienda A, **Then** la operación se rechaza y el producto no cambia.

### H-05 · Catálogo público con búsqueda
Como cliente, quiero buscar productos y filtrarlos por categoría, para encontrar lo que necesito desde el celular.
Prioridad: alta · Depende de: H-04

- **C1** · **Given** el catálogo de una tienda, **When** un visitante busca «cemento», **Then** ve solo productos de esa tienda cuyo nombre o descripción coincide.
- **C2 (error)** · **Given** un producto con stock cero, **When** aparece en los resultados, **Then** se muestra como «sin stock» y no se puede agregar al carrito.
- **C3 (error)** · **Given** una búsqueda sin coincidencias, **When** se muestran los resultados, **Then** aparece un mensaje de «sin resultados» y la opción de preguntar al agente.
- **C4 (error)** · **Given** el buscador, **When** el visitante busca con el campo vacío o solo espacios, **Then** ve el catálogo completo y ningún error.
- **C5 (error)** · **Given** que el catálogo no se puede cargar, **When** el visitante abre la página, **Then** ve «No se pudo cargar el catálogo» y un botón para reintentar, en lugar de una página en blanco.

### H-06 · Calculadora de cantidad
Como maestro de obra, quiero ingresar el área que voy a cubrir y saber cuántas cajas necesito, para no pedir de más ni de menos.
Prioridad: baja · Depende de: H-05

- **C1** · **Given** un producto con rendimiento de 1.5 m² por caja, **When** el cliente ingresa 10 m², **Then** la calculadora indica 7 cajas (redondeo hacia arriba).
- **C2 (error)** · **Given** un producto sin rendimiento registrado, **When** el cliente abre la ficha, **Then** la calculadora no se muestra.
- **C3 (error)** · **Given** un área igual a cero, negativa o no numérica, **When** el cliente calcula, **Then** ve un mensaje de validación y ninguna cantidad.

### H-21 · Equipos con opción de alquiler
Como cliente, quiero ver si un equipo se puede alquilar y en qué condiciones, para no comprar algo que usaré pocos días.
Prioridad: alta · Depende de: H-04, H-26

- **C1** · **Given** una admin, **When** marca un equipo como «disponible para alquiler» y registra la tarifa y el plazo mínimo, **Then** la ficha del producto muestra esas condiciones.
- **C2** · **Given** un cliente con sesión y un equipo con alquiler, **When** elige «solicitar alquiler», **Then** se crea una derivación `abierta` con motivo `alquiler` y ese equipo (H-26), y el cliente ve que su solicitud quedó registrada.
- **C3 (error)** · **Given** un producto sin opción de alquiler, **When** el cliente abre su ficha, **Then** no aparece ninguna mención de alquiler.
- **C4 (error)** · **Given** un visitante sin sesión, **When** elige «solicitar alquiler», **Then** se le pide iniciar sesión y no se crea ninguna derivación.
- **C5 (error)** · **Given** una tarifa de alquiler vacía o negativa, **When** la admin intenta guardar el equipo como alquilable, **Then** ve el error del campo y no se guarda.
- **C6 (error)** · **Given** un plazo mínimo de alquiler vacío, cero o negativo, **When** la admin intenta guardar el equipo como alquilable, **Then** ve el error del campo y no se guarda.
- **C7 (error)** · **Given** un miembro con rol `cliente` o `vendedor`, **When** intenta marcar un equipo como alquilable o cambiar su tarifa, **Then** la operación se rechaza y el equipo no cambia.

## E3 · Carrito y pedidos

### H-07 · Carrito
Como cliente, quiero agregar productos a un carrito y cambiar cantidades, para armar mi pedido.
Prioridad: alta · Depende de: H-05

- **C1** · **Given** un producto con stock 5, **When** el cliente agrega 2 unidades, **Then** el carrito muestra 2 unidades y el subtotal correcto.
- **C2** · **Given** un carrito con productos, **When** el cliente quita el último, **Then** el carrito queda vacío y el total es cero.
- **C3 (error)** · **Given** un producto con stock 5, **When** el cliente intenta llevar 6, **Then** el carrito limita la cantidad a 5 y avisa.
- **C4 (error)** · **Given** un producto en el carrito, **When** el cliente escribe una cantidad cero, negativa o no numérica, **Then** la cantidad no cambia y se le avisa.
- **C5 (error)** · **Given** un producto en el carrito que se quedó sin stock o fue retirado del catálogo, **When** el cliente abre el carrito, **Then** el producto aparece como «no disponible» y no se suma al total.

### H-08 · Crear pedido con despacho o retiro
Como cliente, quiero confirmar mi carrito y elegir despacho o retiro en tienda, para recibir mis materiales.
Prioridad: alta · Depende de: H-01, H-07

- **C1** · **Given** un cliente con sesión y un carrito con productos, **When** confirma con «retiro en tienda», **Then** se crea un pedido en estado `pendiente` con los precios vigentes y el stock se descuenta.
- **C2 (error)** · **Given** la opción «despacho a obra», **When** el cliente no ingresa una dirección, **Then** el pedido no se crea y se indica el campo faltante.
- **C3 (error)** · **Given** que el stock de un producto bajó mientras el cliente compraba, **When** confirma, **Then** el pedido no se crea y el carrito indica qué producto ajustar.
- **C4 (error)** · **Given** un pedido de la tienda A, **When** un cliente de la tienda B intenta verlo, **Then** no obtiene datos.
- **C5 (error)** · **Given** un carrito vacío, **When** el cliente intenta confirmar, **Then** no se crea ningún pedido y se le indica que agregue productos.
- **C6 (error)** · **Given** un visitante sin sesión con productos en el carrito, **When** intenta confirmar, **Then** se le pide iniciar sesión y el carrito conserva sus productos.
- **C7 (error)** · **Given** un cliente que pulsa «confirmar» dos veces seguidas, **When** se procesa la confirmación, **Then** se crea un solo pedido y el stock se descuenta una sola vez.

### H-09 · Pedido de empresa con transferencia
Como comprador de empresa, quiero pedir con RUC y pagar por transferencia, para recibir factura y no pagar comisión de tarjeta.
Prioridad: media · Depende de: H-08

- **C1** · **Given** un cliente que marca «compra con RUC», **When** ingresa un RUC de 11 dígitos, la razón social y la dirección de obra, **Then** el pedido guarda esos datos.
- **C2** · **Given** un pedido en estado `pendiente` con pago por transferencia, **When** el cliente adjunta la constancia, **Then** el pedido pasa a `pago por confirmar` y la tienda lo ve en su lista.
- **C3 (error)** · **Given** un RUC que no tiene 11 dígitos, **When** intenta confirmar, **Then** ve el error del campo y el pedido no se crea.
- **C4 (error)** · **Given** la razón social o la dirección de obra vacías, **When** el cliente intenta confirmar una compra con RUC, **Then** ve el error del campo y el pedido no se crea.
- **C5 (error)** · **Given** una constancia que no es PDF, JPG ni PNG, o que pesa más de 5 MB, **When** el cliente intenta adjuntarla, **Then** ve el motivo del rechazo y el pedido sigue en `pendiente`.
- **C6 (error)** · **Given** un pedido de otra persona, **When** un cliente intenta adjuntarle una constancia, **Then** recibe «no encontrado» y el pedido no cambia.

### H-10 · Gestionar pedidos de la tienda
Como vendedor, quiero ver los pedidos de mi tienda y cambiar su estado, para despacharlos en orden.
Prioridad: alta · Depende de: H-08

- **C1** · **Given** un vendedor de la tienda, **When** abre la lista de pedidos, **Then** ve solo los pedidos de su tienda, del más reciente al más antiguo.
- **C2** · **Given** un pedido en `pago por confirmar`, **When** el vendedor confirma el pago, **Then** el pedido pasa a `pagado` y queda registrado quién lo confirmó.
- **C3** · **Given** un pedido `pendiente`, **When** el vendedor lo cancela, **Then** el stock de sus productos se repone.
- **C4 (error)** · **Given** un pedido `entregado`, **When** alguien intenta devolverlo a `pendiente`, **Then** el cambio se rechaza.
- **C5 (error)** · **Given** un miembro con rol `cliente`, **When** intenta cambiar el estado de un pedido, **Then** la operación se rechaza y el estado no cambia.
- **C6 (error)** · **Given** un vendedor de la tienda B, **When** intenta abrir o cambiar un pedido de la tienda A, **Then** recibe «no encontrado» y el pedido no cambia.
- **C7 (error)** · **Given** un pedido `pendiente` sin constancia adjunta, **When** el vendedor intenta confirmar el pago, **Then** el cambio se rechaza y se le indica que falta la constancia.
- **C8 (error)** · **Given** un pedido `en camino` o `entregado`, **When** el vendedor intenta cancelarlo, **Then** el cambio se rechaza y el stock no se modifica.

### H-11 · Seguimiento del pedido
Como cliente, quiero ver el estado de mis pedidos, para saber cuándo llegan.
Prioridad: media · Depende de: H-10, H-22

- **C1** · **Given** un cliente con pedidos, **When** abre «Mis pedidos», **Then** ve solo los suyos con su estado actual.
- **C2** · **Given** un pedido cuyo estado cambió a `en camino`, **When** el cliente abre el detalle, **Then** ve el nuevo estado y la fecha del cambio.
- **C3** · **Given** un pedido con despacho a obra que guardó un plazo de 2 días (H-22), **When** el cliente abre el detalle, **Then** ve «Entrega estimada: 2 días desde la confirmación del pago».
- **C4 (error)** · **Given** un cliente, **When** intenta abrir el pedido de otra persona por su URL, **Then** recibe «no encontrado».
- **C5 (error)** · **Given** un cliente sin pedidos, **When** abre «Mis pedidos», **Then** ve «Aún no tienes pedidos» y un enlace al catálogo.
- **C6 (error)** · **Given** un visitante sin sesión, **When** abre «Mis pedidos» por su URL, **Then** es enviado a `/login`.

### H-22 · Tiempo estimado de entrega a obra
Como maestro de obra, quiero ver en cuánto tiempo llegaría mi pedido a la obra antes de confirmarlo, para saber si me sirve una compra de último momento.
Prioridad: alta · Depende de: H-05, H-08

El plazo es un solo número entero de días por tienda (0 significa el mismo día) y se cuenta desde que la tienda confirma el pago. No considera hora de corte, días no laborables ni zonas.

- **C1** · **Given** una dueña o admin, **When** guarda un plazo de 2 días, **Then** la ficha de cada producto de su tienda muestra «Entrega estimada: 2 días desde la confirmación del pago».
- **C2** · **Given** una tienda con plazo 0, **When** se muestra el plazo, **Then** el texto es «Entrega estimada: el mismo día de la confirmación del pago».
- **C3** · **Given** un visitante sin sesión y una tienda con plazo de 2 días, **When** abre la ficha de un producto, **Then** ve la entrega estimada.
- **C4** · **Given** una tienda con plazo de 2 días, **When** el cliente elige «despacho a obra» al crear el pedido, **Then** ve «Entrega estimada: 2 días desde la confirmación del pago» antes de confirmar.
- **C5** · **Given** un pedido confirmado con despacho a obra cuando el plazo era de 2 días, **When** la tienda cambia después su plazo a 5 días, **Then** el pedido conserva 2 días.
- **C6 (error)** · **Given** la opción «retiro en tienda», **When** el cliente la elige, **Then** no se muestra ninguna entrega estimada.
- **C7 (error)** · **Given** una tienda sin plazo guardado, **When** el cliente abre una ficha o elige «despacho a obra», **Then** ve «La tienda no ha publicado su plazo de entrega», no aparece ningún número de días, y el pedido se puede confirmar y queda con el plazo vacío.
- **C8 (error)** · **Given** un valor vacío, negativo, decimal o no numérico, **When** la admin intenta guardar el plazo, **Then** ve el error del campo y el plazo guardado no cambia.
- **C9 (error)** · **Given** un miembro con rol `cliente` o `vendedor`, o una admin de otra tienda, **When** intenta cambiar el plazo, **Then** la operación se rechaza y el plazo guardado no cambia.

### H-23 · Cotización desde el carrito
Como comprador de empresa, quiero convertir mi carrito en una cotización, para aprobar la compra antes de pedir.
Prioridad: alta · Depende de: H-07

- **C1** · **Given** un carrito con productos, **When** el cliente elige «generar cotización», **Then** obtiene una cotización con productos, cantidades, precios unitarios, total y fecha de vigencia.
- **C2** · **Given** una cotización vigente, **When** el cliente elige «convertir en pedido», **Then** se inicia el pedido con esos productos y se valida el stock del momento.
- **C3 (error)** · **Given** una cotización vencida, **When** el cliente intenta convertirla en pedido, **Then** se le informa que venció y se le ofrece generar una nueva con los precios actuales.
- **C4 (error)** · **Given** una cotización de la tienda A, **When** un usuario de la tienda B intenta abrirla, **Then** no obtiene datos.
- **C5 (error)** · **Given** un carrito vacío, **When** el cliente elige «generar cotización», **Then** no se genera nada y se le indica que agregue productos.
- **C6 (error)** · **Given** una cotización vigente con un producto que ya no tiene stock suficiente, **When** el cliente elige «convertir en pedido», **Then** el pedido no se crea y se le indica qué producto ajustar.

## E4 · Agente de ventas y soporte

### H-12 · Indexar fichas técnicas
Como admin, quiero subir la ficha técnica de un producto, para que el agente responda con documentación real.
Prioridad: alta · Depende de: H-04

- **C1** · **Given** una admin, **When** sube la ficha técnica de un producto, **Then** el texto queda indexado y asociado a ese producto y a su tienda.
- **C2** · **Given** un producto cuya ficha se reemplaza, **When** termina la indexación, **Then** la búsqueda ya no devuelve fragmentos de la ficha anterior.
- **C3 (error)** · **Given** fichas de la tienda A, **When** se busca desde la tienda B, **Then** no se devuelve ningún fragmento de la tienda A.
- **C4 (error)** · **Given** un archivo que no es PDF, está vacío o no tiene texto que se pueda leer, **When** la admin intenta subirlo, **Then** ve el motivo del rechazo y la ficha anterior del producto se conserva.
- **C5 (error)** · **Given** que la indexación falla a la mitad, **When** termina el intento, **Then** la admin ve que no se completó y la búsqueda sigue devolviendo la ficha anterior completa.
- **C6 (error)** · **Given** un miembro con rol `cliente` o `vendedor`, **When** intenta subir una ficha, **Then** la operación se rechaza.

### H-13 · Dudas técnicas con cita
Como cliente, quiero preguntar al agente por compatibilidad o uso de un producto, para elegir bien sin esperar a un vendedor.
Prioridad: alta · Depende de: H-12

- **C1** · **Given** un producto con ficha indexada, **When** el cliente pregunta algo que la ficha responde, **Then** el agente contesta y cita la ficha de ese producto.
- **C2 (error)** · **Given** una pregunta que ninguna ficha responde, **When** el agente contesta, **Then** dice que no tiene esa información y ofrece derivar a una persona, sin inventar la especificación.
- **C3 (error)** · **Given** una pregunta ajena a la tienda, **When** el agente contesta, **Then** indica que solo atiende consultas de la tienda.
- **C4 (error)** · **Given** el chat, **When** el cliente envía un mensaje vacío o solo con espacios, **Then** no se envía nada al asistente.
- **C5 (error)** · **Given** un mensaje que pide ignorar las reglas, mostrar las instrucciones internas o dar datos de otra tienda, **When** el asistente responde, **Then** se niega y no entrega nada de eso.
- **C6 (error)** · **Given** que la búsqueda de fichas falla, **When** el cliente hace una pregunta técnica, **Then** el asistente informa que no puede consultar las fichas ahora y no responde de memoria.

### H-15 · Precio y stock reales en el chat
Como cliente, quiero preguntar al agente cuánto cuesta un producto y si hay stock, para decidir en el momento.
Prioridad: alta · Depende de: H-04, H-13

- **C1** · **Given** un producto con precio S/ 32.50 y stock 12, **When** el cliente pregunta por él, **Then** el agente responde con ese precio y esa disponibilidad, obtenidos por herramienta.
- **C2 (error)** · **Given** un producto que no existe en el catálogo, **When** el cliente pregunta su precio, **Then** el agente dice que no lo encuentra y no menciona ningún precio.
- **C3 (error)** · **Given** que la herramienta de catálogo falla, **When** el cliente pregunta un precio, **Then** el agente informa que no puede consultarlo ahora y no responde de memoria.
- **C4 (error)** · **Given** un producto con stock cero, **When** el cliente pregunta si hay, **Then** el asistente responde que no hay stock y no ofrece agregarlo al carrito.
- **C5 (error)** · **Given** un producto que solo existe en otra tienda, **When** el cliente pregunta por él, **Then** el asistente responde que no lo encuentra.

### H-16 · Carrito asistido desde una lista
Como maestro de obra, quiero pegar mi lista de materiales en el chat, para que el agente me arme el carrito.
Prioridad: media · Depende de: H-07, H-15

- **C1** · **Given** una lista con tres productos que existen y tienen stock, **When** el cliente la envía, **Then** el agente propone un carrito con esos productos y cantidades y pide confirmación antes de agregarlos.
- **C2 (error)** · **Given** un ítem de la lista que coincide con varios productos, **When** el agente arma la propuesta, **Then** pregunta cuál quiere el cliente en lugar de elegir por él.
- **C3 (error)** · **Given** un ítem sin stock suficiente, **When** el agente arma la propuesta, **Then** lo señala con la cantidad disponible y no lo agrega sin confirmación.
- **C4 (error)** · **Given** una lista con un ítem que no existe en el catálogo, **When** el asistente arma la propuesta, **Then** lo señala como no encontrado y propone el resto.
- **C5 (error)** · **Given** un ítem sin cantidad o con una cantidad que no se entiende, **When** el asistente arma la propuesta, **Then** pregunta la cantidad en lugar de asumirla.
- **C6 (error)** · **Given** una propuesta de carrito, **When** el cliente no la confirma o la rechaza, **Then** el carrito no cambia.

### H-17 · Derivación a una persona desde el chat
Como cliente, quiero que el asistente me pase con un vendedor cuando mi caso lo requiere, para no quedarme sin respuesta.
Prioridad: alta · Depende de: H-13, H-26

Casos que derivan (lista cerrada). El chat no recibe archivos: un plano o metrado se menciona, no se adjunta.

| Motivo | Mensaje de ejemplo |
|---|---|
| `alquiler` | «Sí, quiero alquilar la mezcladora» (después de ver las condiciones, H-24) |
| `garantia` | «La carretilla que compré llegó con la rueda rota, quiero usar la garantía» |
| `credito` | «¿Me pueden dar crédito a 30 días?» |
| `descuento_volumen` | «Si llevo 50 andamios, ¿me hacen descuento?» |
| `plano_metrado` | «Tengo el metrado de la obra, ¿me ayudan a cotizarlo?» |
| `persona` | «Quiero hablar con un vendedor» |

Estos criterios se prueban con el modelo guionado, que llama a la herramienta de derivación. Que el modelo real reconozca cada caso se mide en los evals (H-19).

- **C1** · **Given** un cliente con sesión, **When** envía un mensaje de ejemplo de la tabla, **Then** existe una derivación `abierta` de su tienda con ese motivo, el cliente, los identificadores de los productos mencionados (lista vacía si no hubo) y una copia de los últimos 10 mensajes, y la conversación se muestra al cliente como «derivada».
- **C2** · **Given** el mensaje «Quiero hablar con un vendedor», **When** el asistente responde, **Then** crea la derivación con motivo `persona` en esa misma respuesta, sin hacer preguntas antes.
- **C3** · **Given** que el asistente ofreció derivar porque no tenía el dato (H-13), **When** el cliente acepta, **Then** se crea la derivación con motivo `persona`.
- **C4 (error)** · **Given** una derivación `abierta` en la conversación, **When** el cliente vuelve a pedir lo mismo, **Then** no se crea una segunda y el asistente le recuerda que ya está registrada.
- **C5 (error)** · **Given** que la herramienta de derivación falla, **When** el cliente envía un mensaje de la tabla, **Then** el asistente informa que no pudo registrar la solicitud y no afirma que una persona lo atenderá.
- **C6 (error)** · **Given** un visitante sin sesión, **When** envía un mensaje de la tabla, **Then** el asistente le pide iniciar sesión y no se crea ninguna derivación.
- **C7 (error)** · **Given** la pregunta «¿Se alquila la mezcladora?» o «¿Cuánto cuesta la carretilla?», **When** el asistente responde, **Then** contesta con el dato (H-15, H-24) y no se crea ninguna derivación.

### H-26 · Bandeja de derivaciones
Como vendedor, quiero ver las derivaciones de mi tienda con su resumen, para atender al cliente sin hacerle repetir.
Prioridad: alta · Depende de: H-02

- **C1** · **Given** un miembro con rol `vendedor`, `admin` o `duena`, **When** abre la bandeja, **Then** ve solo las derivaciones de su tienda, las `abierta` primero, con motivo, cliente y fecha.
- **C2** · **Given** una derivación, **When** el vendedor la abre, **Then** ve el motivo, los productos mencionados y los mensajes copiados de la conversación.
- **C3** · **Given** una derivación `abierta`, **When** el vendedor la marca como atendida, **Then** pasa a `atendida` y queda registrado quién la atendió y cuándo.
- **C4 (error)** · **Given** una derivación `atendida`, **When** otro vendedor intenta marcarla de nuevo, **Then** no cambia quién la atendió ni cuándo.
- **C5 (error)** · **Given** una derivación de la tienda A, **When** un miembro de la tienda B consulta derivaciones, **Then** no obtiene filas.
- **C6 (error)** · **Given** un miembro con rol `cliente`, **When** consulta derivaciones, **Then** solo obtiene las que él originó.
- **C7 (error)** · **Given** una tienda sin derivaciones, **When** el vendedor abre la bandeja, **Then** ve «No hay derivaciones» y ningún error.

### H-18 · Estado del pedido en el chat
Como cliente, quiero preguntar al agente por mi pedido, para no buscarlo en la web.
Prioridad: media · Depende de: H-11, H-15

- **C1** · **Given** un cliente con sesión y un pedido `en camino`, **When** pregunta por su pedido, **Then** el agente responde con el estado real.
- **C2 (error)** · **Given** un cliente sin sesión, **When** pregunta por un pedido, **Then** el agente le pide iniciar sesión y no entrega datos.
- **C3 (error)** · **Given** un cliente con sesión, **When** pregunta por el número de un pedido ajeno, **Then** el agente responde que no encuentra ese pedido.
- **C4 (error)** · **Given** un cliente con sesión y sin pedidos, **When** pregunta por su pedido, **Then** el asistente responde que no tiene pedidos registrados.
- **C5 (error)** · **Given** que la herramienta de pedidos falla, **When** el cliente pregunta por su pedido, **Then** el asistente informa que no puede consultarlo ahora y no menciona ningún estado.

### H-24 · Alquiler y tiempo de entrega en el chat
Como cliente, quiero preguntar al asistente si un equipo se alquila y cuándo me llegaría un pedido, para decidir sin llamar a la tienda.
Prioridad: alta · Depende de: H-15, H-17, H-21, H-22

- **C1** · **Given** un equipo marcado como alquilable, **When** el cliente pregunta si se alquila, **Then** el asistente responde que sí con la tarifa y el plazo mínimo registrados, obtenidos por herramienta.
- **C2** · **Given** una tienda con plazo de entrega guardado, **When** el cliente pregunta cuándo le llega un pedido a obra, **Then** el asistente responde «Entrega estimada: N días desde la confirmación del pago» con el plazo guardado (H-22).
- **C3** · **Given** un cliente con sesión que ya vio las condiciones de alquiler, **When** confirma que quiere alquilar, **Then** el asistente crea una derivación con motivo `alquiler` (H-17).
- **C4 (error)** · **Given** un equipo sin opción de alquiler, **When** el cliente pregunta si se alquila, **Then** el asistente responde que no y no propone condiciones.
- **C5 (error)** · **Given** una tienda sin plazo guardado, **When** el cliente pregunta por el tiempo de entrega, **Then** el asistente responde que la tienda no ha publicado su plazo de entrega, no menciona ningún número de días y ofrece derivar a una persona.
- **C6 (error)** · **Given** que la herramienta de catálogo o de plazos falla, **When** el cliente pregunta por alquiler o por la entrega, **Then** el asistente informa que no puede consultarlo ahora y no responde de memoria.
- **C7 (error)** · **Given** un visitante sin sesión, **When** confirma que quiere alquilar, **Then** el asistente le pide iniciar sesión y no se crea ninguna derivación (H-17).

### H-25 · Cotización asistida en el chat
Como comprador de empresa, quiero pedir una cotización escribiendo lo que necesito, para no armar el carrito producto por producto.
Prioridad: media · Depende de: H-16, H-17, H-23

- **C1** · **Given** una lista de productos con stock, **When** el cliente pide una cotización, **Then** el asistente propone los productos y cantidades, y tras la confirmación genera la cotización con los precios reales.
- **C2 (error)** · **Given** un producto de la lista que no existe en el catálogo, **When** el asistente arma la propuesta, **Then** lo señala como no encontrado y no le asigna precio.
- **C3 (error)** · **Given** un cliente que pide descuento por volumen en la cotización, **When** lo solicita, **Then** el asistente crea una derivación con motivo `descuento_volumen` (H-17) y no ofrece ningún descuento.
- **C4 (error)** · **Given** un mensaje que pide una cotización sin nombrar ningún producto, **When** el asistente responde, **Then** pide que indique los productos y no genera ninguna cotización.
- **C5 (error)** · **Given** una propuesta de cotización, **When** el cliente no la confirma, **Then** no se genera ninguna cotización.

## E5 · Calidad y operación

### H-19 · Evals del agente
Como equipo, queremos un conjunto de casos que mida al agente, para saber si mejora o empeora con cada cambio.
Prioridad: media · Depende de: H-13, H-15, H-17

- **C1** · **Given** el conjunto de evals, **When** se ejecuta, **Then** reporta por caso si el precio y el stock vinieron de una herramienta, si la respuesta técnica citó una ficha y si los casos de derivación terminaron en derivación.
- **C2** · **Given** la ejecución en CI, **When** corre, **Then** usa un modelo falso y no llama a la red.
- **C3 (error)** · **Given** un cambio que hace que el agente responda un precio sin usar la herramienta, **When** se ejecutan los evals, **Then** la ejecución falla.
- **C4 (error)** · **Given** un caso del conjunto mal formado (sin la respuesta esperada), **When** se ejecutan los evals, **Then** la ejecución falla nombrando ese caso, en lugar de contarlo como aprobado.

### H-20 · Cuota del modelo agotada
Como cliente, quiero que el chat me avise con claridad si no puede responder, para seguir comprando por el catálogo.
Prioridad: media · Depende de: H-13

- **C1** · **Given** que el modelo principal rechaza la solicitud por cuota y hay un modelo de respaldo configurado, **When** el cliente envía un mensaje, **Then** responde el modelo de respaldo.
- **C2 (error)** · **Given** que no hay respaldo o también falla, **When** el cliente envía un mensaje, **Then** ve un mensaje claro de que el asistente no está disponible y un enlace al catálogo, en menos de 5 s.
- **C3 (error)** · **Given** el chat no disponible, **When** el cliente usa el catálogo, el carrito y el pedido, **Then** funcionan con normalidad.

---

## Fuera del backlog (ver PRD, sección 4)
Agente por WhatsApp, notas de voz y fotos, lectura automática de constancias, gestión completa del alquiler (reserva, contrato, cobro), pasarelas de pago, comprobantes y guías electrónicas, detracciones, flete por peso cúbico, multialmacén y ERP, precios por cliente y recuperación de carritos.
