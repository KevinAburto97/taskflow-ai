# Bitácora IA

## Revisión adversarial del backlog: H-17 y H-22

Se revisaron dos historias de `docs/backlog.md` (contra `docs/PRD.md` v0.2) con un subagente de solo lectura que siguió la definición `.claude/agents/revisor-adversarial.md`. Devolvió 38 críticas: 21 de H-17 (derivación a una persona) y 17 de H-22 (tiempo estimado de entrega a obra). Su veredicto para ambas fue «necesita cambios».

Las críticas aceptadas ya están aplicadas en el backlog: se reescribieron H-17 y H-22, se creó H-26 (bandeja de derivaciones) y se ajustaron H-08, H-11, H-21, H-24 y H-25. El PRD no se tocó.

### H-17 · Derivación a una persona

| # | Crítica | Decisión | Razón |
|---|---|---|---|
| H-17-1 | «When el agente lo detecta» no es una acción que se pueda provocar: es lo que se quiere probar | Aceptada | Era el criterio principal y no decía qué entrada lo dispara. Ahora el When es «el cliente envía un mensaje de ejemplo». |
| H-17-2 | Cinco disparadores en un solo criterio | Aceptada en parte | Se agregó una tabla con un motivo y un mensaje de ejemplo por caso. Se descarta escribir un criterio por disparador: serían seis criterios iguales; la tabla da lo mismo y la prueba la recorre. |
| H-17-3 | «Derivación» no estaba definida (campos, estado) | Aceptada | Sin eso solo se podía probar que «existe una fila». Ahora: estado `abierta`, motivo, cliente, tienda, productos mencionados y copia de mensajes. |
| H-17-4 | Ninguna historia crea la pantalla donde el vendedor abre derivaciones | Aceptada | El criterio usaba algo que nadie construía. Se creó H-26. |
| H-17-5 | «Resumen de la conversación» lo redacta el modelo y no se puede decidir si pasa | Aceptada | Se reemplazó por contenido comprobable: motivo, identificadores de productos y los últimos 10 mensajes. El número 10 es decisión mía. |
| H-17-6 | «Sin insistir» admite dos lecturas | Aceptada | Ahora: crea la derivación en esa misma respuesta, sin preguntas previas. |
| H-17-7 | Falta el caso en que falla la creación de la derivación | Aceptada | El asistente podía prometer atención humana sin que existiera el registro. Contradice la regla de las notas: no inventar ni asumir. |
| H-17-8 | Sin aislamiento entre tiendas ni permisos por rol | Aceptada | Es regla del proyecto (`organizacion_id` y RLS). Quedó en H-26, incluido el rol `cliente`. |
| H-17-9 | No dice si el cliente tiene sesión; sin ella no hay a quién contactar | Aceptada | Se exige sesión, igual que H-18. Es la opción más simple; si se quiere derivar a visitantes hay que decidir qué dato de contacto pedir. |
| H-17-10 | «Solicitud de alquiler» (H-21, H-24) y «derivación» (H-17) podían ser dos registros para lo mismo | Aceptada | La solicitud de alquiler es una derivación con motivo `alquiler` y requiere que el cliente lo confirme. Se corrigieron H-21 y H-24. |
| H-17-11 | H-24 y H-25 usan la derivación sin depender de H-17, y H-17 iba después en el orden | Aceptada | Se agregaron las dependencias, H-17 pasa antes de H-24 y se cubre «el cliente acepta la derivación ofrecida». |
| H-17-12 | El PRD dice planos «complejos» y «envía un plano» supone adjuntar archivos | Aceptada en parte | El chat no recibe archivos (el PRD los deja fuera): el plano se menciona. Se descarta distinguir «complejo»: no hay forma de verificarlo, así que toda mención de plano o metrado deriva. Queda pendiente alinear la frase del PRD. |
| H-17-13 | Falta el caso de solicitud repetida | Aceptada | Un cliente que insiste llenaría la bandeja de duplicados. |
| H-17-14 | No hay caso negativo: derivar todo haría pasar la historia | Aceptada | Hundiría la métrica de resolución del PRD. Se agregó un criterio con preguntas que deben responderse sin derivar. |
| H-17-15 | Con el modelo falso no se prueba la «detección», solo la herramienta | Aceptada | La historia lo dice ahora: los criterios prueban lo determinista con el modelo guionado; reconocer el caso se mide en los evals (H-19). |
| H-17-16 | El resumen exige guardar conversaciones y «el pedido» depende de H-18 | Aceptada en parte | Se quitó «el pedido». Se descarta crear una historia de almacenamiento de conversaciones: la derivación guarda su propia copia de los mensajes al crearse. |
| H-17-17 | Son dos historias: crear la derivación y atenderla | Aceptada | Actores y pantallas distintas. H-17 queda para el chat y H-26 para el vendedor. |
| H-17-18 | «Avisa al cliente» no tiene texto, estado ni canal | Aceptada en parte | Se agregó un observable: la conversación se muestra como «derivada». Se descarta fijar la frase exacta (es de la spec). El canal por el que responde el vendedor sigue sin decidir. |
| H-17-19 | La derivación no tiene ciclo de vida ni registro de quién atendió | Aceptada en parte | H-26 registra `abierta` y `atendida`, quién y cuándo, porque la métrica del PRD lo necesita. Se descartan más estados: nadie los pidió. |
| H-17-20 | «Cuando mi caso lo requiere» no dice quién lo decide | Descartada | Es el enunciado de la historia, no un criterio. Los criterios ya lo acotan y la tabla quedó marcada como lista cerrada. |
| H-17-21 | Si el modelo no está disponible, no hay forma de pedir una persona | Descartada | Es un requisito nuevo que no está en las notas ni en el PRD y pertenece a H-20, no a H-17. Queda como pregunta abierta. |

### H-22 · Tiempo estimado de entrega a obra

| # | Crítica | Decisión | Razón |
|---|---|---|---|
| H-22-1 | Ningún criterio crea la configuración del plazo; solo estaba el caso negativo | Aceptada | Faltaba el camino feliz. Ahora una dueña o admin lo guarda y se ve su efecto. |
| H-22-2 | No se define qué es un plazo (unidad, duración o fecha) ni hay un valor de ejemplo | Aceptada | Ahora es un número entero de días, 0 significa el mismo día, y los criterios usan «2 días» con el texto exacto. Es decisión mía, por confirmar. |
| H-22-3 | Singular y plural mezclados: ¿un plazo o varios? | Aceptada | Un solo plazo por tienda, coherente con el supuesto 5 del PRD. Se unificó el texto. |
| H-22-4 | «Indicado como estimación» no dice qué se observa | Aceptada | Se fijó la etiqueta «Entrega estimada: …». |
| H-22-5 | Falta el caso de otra tienda y el de valores inválidos | Aceptada | Aislamiento es regla del proyecto; la validación ya existía en H-04 y H-21 y aquí faltaba. |
| H-22-6 | El detalle del pedido lo crea H-11, que no era dependencia | Aceptada | H-22 solo exige que el pedido guarde el plazo; mostrarlo en el detalle pasó a ser un criterio de H-11. |
| H-22-7 | «El tiempo que se le mostró al confirmar» no prueba que se guarde una copia | Aceptada | La prueba pasaba leyendo el valor actual. Ahora el criterio cambia el plazo de 2 a 5 y exige que el pedido conserve 2. |
| H-22-8 | El PRD dice que el catálogo también muestra el tiempo y ninguna historia lo cubría | Aceptada | Es el centro de la molestia: saber si llega a tiempo antes de armar el carrito. Se muestra en la ficha del producto y se agregó H-05 como dependencia. |
| H-22-9 | «La tienda confirmará el plazo» promete algo que nadie construye | Aceptada en parte | Se cambió el mensaje por «La tienda no ha publicado su plazo de entrega», se aclaró que no aparece ningún número y que el pedido se puede confirmar. Se descarta crear un flujo para que la tienda fije el plazo por pedido: es alcance nuevo. |
| H-22-10 | No dice desde cuándo corre el plazo | Aceptada | Con pago por transferencia, «2 días» era ambiguo. Corre desde que la tienda confirma el pago y el texto lo dice. Es decisión mía, por confirmar. |
| H-22-11 | Mezcla configurar el plazo y mostrarlo: son dos historias | Descartada | Con un solo número por tienda, configurar es un campo. Separarlo deja una historia que por sí sola no entrega nada al cliente. |
| H-22-12 | Falta el caso de retiro en tienda | Aceptada | Mostrar una entrega estimada en un retiro confunde. |
| H-22-13 | H-08 dice «despacho» y H-22 «despacho a obra» | Aceptada | Se unificó a «despacho a obra» en H-08 y se indica que el estimado aparece al elegir la opción. |
| H-22-14 | Web y chat daban mensajes distintos cuando no hay plazo | Aceptada | El PRD pide que la web y el asistente digan lo mismo. H-24 usa ahora el mismo mensaje. |
| H-22-15 | «La operación se rechaza» no dice cómo se observa | Aceptada | Cambio barato: «y el plazo guardado no cambia». |
| H-22-16 | No dice si el estimado se ve sin sesión | Aceptada | El maestro decide antes de registrarse. Hay un criterio para el visitante en la ficha del producto. |
| H-22-17 | Un plazo fijo ignora hora de corte y días no laborables | Descartada | El PRD lo deja fuera (supuesto 5) y el plazo se muestra como estimación. La limitación quedó escrita en la historia. |

**Balance:** 28 aceptadas, 6 aceptadas en parte y 4 descartadas.

### Decisiones mías que falta confirmar

1. El plazo de entrega es un número entero de días por tienda y se cuenta desde que la tienda confirma el pago.
2. Para pedir una derivación o un alquiler hay que tener sesión iniciada.
3. Toda mención de plano o metrado deriva a un vendedor, sin distinguir si es complejo.
4. La derivación copia los últimos 10 mensajes de la conversación.

### Preguntas abiertas

- ¿Por qué canal responde el vendedor al cliente que fue derivado?
- ¿Debe existir una forma de pedir atención humana cuando el asistente no está disponible?

### Pendiente en el PRD (próxima versión)

- Sección 3: «planos o metrados complejos» debe decir «planos o metrados», y la solicitud de alquiler debe nombrarse como derivación.
- Sección 7: agregar a los supuestos las decisiones 1 y 2 de arriba.

## Casos de error visibles en todo el backlog

Al revisar el backlog, los casos de error no se distinguían: estaban mezclados con el resto o faltaban (por ejemplo, H-01 no decía qué pasa con un correo mal formado o una contraseña débil).

Cambio aplicado a las 26 historias de `docs/backlog.md`:

- Los criterios van numerados por historia (C1, C2…) y los de error llevan la marca **(error)**, para citarlos en la spec y en el PR.
- Se agregaron los errores que faltaban: dato inválido o vacío, sin sesión, sin permiso, otra tienda, duplicados y dependencias que fallan.

Decisiones mías que falta confirmar:

1. Contraseña: mínimo 8 caracteres, con al menos una letra y un número (H-01).
2. Constancia de pago: solo PDF, JPG o PNG, hasta 5 MB (H-09).
3. Una tienda no puede quedarse sin `duena` (H-03).
4. No se puede cancelar un pedido `en camino` o `entregado`, ni confirmar un pago sin constancia (H-10).

## H-01 · Verificación de la spec e implementación

Antes de aprobar `specs/H-01.md` se contrastó con el código y las dependencias instaladas. La propuesta era viable, pero hubo que corregir cinco puntos:

| # | Hallazgo | Qué se hizo |
|---|---|---|
| 1 | La spec pedía que las acciones de servidor recibieran el cliente de Supabase por parámetro. Una acción de servidor es un punto de entrada público | Se separó: lógica con el cliente inyectado en `lib/auth/servicio.ts` y acciones delgadas en `app/(auth)/acciones.ts` |
| 2 | Las E2E no podían crear cuentas: Playwright levanta la aplicación en modo `memoria` | Las E2E con cuentas solo corren con `E2E_SUPABASE=1`; en modo `memoria` se prueban C9 y C12 |
| 3 | La regla de la contraseña (`[A-Za-z]`) no contaba la ñ ni las tildes como letras | Se cambió por `\p{L}` y hay una prueba con «ññññññ12» |
| 4 | No existía un campo de formulario en el design system | Se creó `components/ui/campo.tsx` |
| 5 | Los nombres de las opciones de contraseña de `supabase/config.toml` estaban escritos de memoria | Se consultó la referencia de la CLI: no aparecen `minimum_password_length` ni `password_requirements`. No se tocó `config.toml`. La confirmación de correo (`auth.email.enable_confirmations`) ya viene desactivada por defecto |

Se agregó al contrato un campo que la spec no tenía: el resultado con error devuelve el correo para rellenar el formulario. La contraseña nunca se devuelve.

Evidencia del rojo (antes de escribir el código, `npm test`):

```text
 ❯ tests/unit/auth/rutas.test.ts (0 test)
 ❯ tests/unit/auth/esquemas.test.ts (0 test)
 ❯ tests/unit/auth/servicio.test.ts (0 test)
⎯⎯⎯⎯⎯⎯ Failed Suites 3 ⎯⎯⎯⎯⎯⎯⎯
```

Después de implementar: `npm test` 72 pruebas en verde, `npm run typecheck` y `npm run lint` sin errores, `npm run test:e2e` 6 aprobadas y 3 omitidas (las que necesitan Supabase local).

No verificado: los flujos de punta a punta contra Supabase real (C1, C2, C3, C4 y el regreso de C9). La CLI de Supabase no está instalada en esta máquina.

## H-01 · Revisión adversarial de la spec y del código

Con la historia ya implementada, el subagente `revisor-adversarial` revisó `specs/H-01.md` contra el código y las pruebas. Devolvió 23 críticas y el veredicto «necesita cambios». Las aceptadas ya están aplicadas en la spec, el código, las pruebas y el backlog.

| # | Crítica | Decisión | Razón |
|---|---|---|---|
| H-01-1 | La regla «sesión iniciada sin confirmar el correo» dependía de una configuración declarada opcional | Aceptada en parte | Se fijó `auth.email.enable_confirmations = false` en `supabase/config.toml` y la spec lo exige también en el proyecto alojado. Queda sin resolver qué pasa con una cuenta creada sin sesión si alguien activa la confirmación: se muestra el mensaje de fallo. |
| H-01-2 | La E2E de C6 pasaba siempre: comprobaba un texto que ya estaba en la ayuda del campo | Aceptada | Era una prueba que no podía fallar. Ahora afirma sobre el elemento de error y `aria-invalid`, y que antes de enviar no existe. De paso, la ayuda ya no se repite cuando hay error. |
| H-01-3 | El CI no ejecuta ninguna E2E; varios criterios solo se prueban contra un cliente falso | Aceptada en parte | La spec lo declara: las E2E se corren en local antes del PR y dice qué queda sin prueba automática. Se descarta cambiar el CI: es una decisión del proyecto, no de esta historia. |
| H-01-4 | Los códigos de error de Supabase los devuelve el mismo falso que escribí; C7 no tenía E2E | Aceptada | Se agregó la E2E de C7 con Supabase local. Los códigos siguen sin confirmarse contra el servicio real hasta que esa E2E se ejecute. |
| H-01-5 | «No se revela si un correo tiene cuenta» contradice el mensaje del registro con correo repetido | Aceptada | La regla 6 se acotó al inicio de sesión y la regla 7 declara que en esta versión el registro sí lo deja deducir. |
| H-01-6 | La spec no decía qué pasa si falla el cierre de sesión; el código lo había decidido solo | Aceptada | Nuevo criterio C13: la persona sigue en su cuenta y ve el mensaje. |
| H-01-7 | «No responde» no tenía límite de tiempo y el código esperaba sin fin | Aceptada | Límite de 10 segundos en el servicio, con prueba de un servicio que nunca responde. «Sin sesión» se definió como «abrir `/cuenta` envía a `/login`». El número 10 es decisión mía. |
| H-01-8 | C9 prometía llegar a `/tienda/nueva`, que todavía no existe | Aceptada | C9 solo verifica el regreso a `/cuenta`; para `/tienda/nueva` verifica la redirección. La página es de H-02. |
| H-01-9 | Ninguna prueba cubría `siguiente` en el registro: una redirección abierta habría pasado | Aceptada | Pruebas nuevas para el registro con destino interno y externo. C10 nombra también `/registro`. |
| H-01-10 | El máximo de 72 se medía en caracteres y el servicio lo mide en bytes | Aceptada | El esquema mide bytes UTF-8, con prueba de 40 «ñ» y un número. El límite del servicio no lo verifiqué; ser más estricto no hace daño. |
| H-01-11 | Con límite de intentos, el mensaje invitaba a reintentar | Aceptada | Nuevo criterio C14 y mensaje «Demasiados intentos…» ante una respuesta 429. |
| H-01-12 | No se define qué pasa si alguien con sesión abre `/login` o `/registro` | Descartada | Hoy el formulario se muestra y un nuevo inicio reemplaza la sesión, sin daño. Es comportamiento nuevo que nadie pidió. Queda como pregunta abierta. |
| H-01-13 | El filtro del proxy deja fuera URLs terminadas en `.png`, aunque sean protegidas | Aceptada en parte | La spec dice ahora que cada página protegida comprueba la sesión por su cuenta, como ya hace `/cuenta`. Se descarta cambiar el filtro: hoy no hay fuga. |
| H-01-14 | Las E2E afirmaban menos que los criterios | Aceptada en parte | Se agregaron las aserciones que faltaban (C2 llega a `/`, «sin sesión» en C4, error por campo en C5, C6 y C8). Se descarta el caso de `/cuenta` en modo memoria: `/tienda/nueva` ya ejercita el proxy. |
| H-01-15 | La spec escribía la dirección de login sin codificar | Aceptada | Corregido a `/login?siguiente=%2Fcuenta` y se aclaró que conserva los parámetros. |
| H-01-16 | El código devuelve el correo al formulario y el contrato no lo decía | Aceptada | Agregado al contrato y a la regla 14. |
| H-01-17 | `destinoSeguro` es más estricto que la regla 5 | Aceptada | Se actualizó la regla con la condición real. |
| H-01-18 | «La contraseña no se escribe en registros» no tenía prueba | Aceptada en parte | Prueba que espía la consola durante el registro y el inicio de sesión. Se descarta un criterio aparte de accesibilidad: lo cubre la E2E corregida. |
| H-01-19 | El backlog decía «no se envía nada» y la spec «no se llama al servicio» | Aceptada | Se alineó el backlog. |
| H-01-20 | Sin prueba del correo de más de 254 caracteres; configuración inválida daba error 500 | Aceptada en parte | Prueba agregada, y las acciones responden con el mensaje de fallo. Las páginas siguen fallando con configuración inválida: un error de despliegue debe notarse. |
| H-01-21 | El literal del aviso de modo memoria era ambiguo | Aceptada en parte | Se fijó el texto exacto. Se descarta cambiarlo en `/registro`: el aviso se entiende. |
| H-01-22 | Un servidor de desarrollo abierto puede dejar las E2E en el modo equivocado | Aceptada | Documentado en la spec, junto con cómo limpiar las cuentas de prueba. |
| H-01-23 | Son dos historias en una | Descartada | Ya está implementada y probada; dividirla ahora no aporta. |

**Balance:** 14 aceptadas, 7 aceptadas en parte y 2 descartadas.

Estado final: `npm test` 83 pruebas en verde, `npm run typecheck` y `npm run lint` sin errores, `npm run test:e2e` 6 aprobadas y 4 omitidas (las que necesitan Supabase local).

Preguntas abiertas: ¿se acepta que el registro deje deducir si un correo tiene cuenta?, ¿qué debe pasar si alguien con sesión abre `/login`?, ¿las E2E deben correr en el CI?

## H-01 · Modo demostración con datos de ejemplo

Pedido: que la aplicación funcione sin `.env.local` ni Docker, con datos de ejemplo, mientras no haya Supabase. Antes, en modo `memoria` el inicio de sesión estaba deshabilitado (C12).

Qué cambió, en el orden del proyecto (spec, pruebas en rojo, código):

- **Spec:** la regla 13 ahora describe el modo demostración; se agregaron las reglas 15 y 16 y los criterios C15 y C16. C12 quedó solo para producción.
- **Código:** cuentas de ejemplo en `lib/repositorio/datos-demo.ts`, almacén en memoria en `lib/repositorio/memoria.ts`, cliente de demostración con la misma forma que el de Supabase y `lib/auth/sesion.ts` como punto único para saber quién tiene sesión.

Decisiones mías:

| Decisión | Razón |
|---|---|
| El modo demostración no existe en producción | Las cuentas de ejemplo tienen una contraseña pública. Una versión desplegada con `memoria` quedaría con acceso conocido |
| Las contraseñas se guardan con hash también en la demostración | Para no dejar en el proyecto un ejemplo de contraseñas en claro |
| La sesión es una cookie con un identificador aleatorio que el servidor reconoce | Una cookie con el correo adentro se podría falsificar |
| El proxy solo comprueba que la cookie exista; la página comprueba que sea válida | El proxy no comparte la memoria del servidor de páginas. La regla 8 ya exigía que cada página protegida revise la sesión |
| Solo hay usuarios de ejemplo, no productos ni pedidos | Ninguna historia implementada los usa todavía; cada historia agrega los suyos |

Evidencia del rojo (`npm test`, antes del código): 3 archivos nuevos sin poder cargarse y 27 pruebas de `servicio.test.ts` fallando por el cambio de contrato.

Después: `npm test` 101 pruebas en verde, `npm run typecheck` y `npm run lint` sin errores, `npm run test:e2e` 10 de 10. Por primera vez los flujos de registro, inicio y cierre de sesión corrieron de punta a punta en un navegador.

Dos E2E fallaron en la primera corrida por la prueba, no por la aplicación: `getByRole("alert")` coincidía también con un elemento interno de Next. Se acotó al formulario.

Sigue sin verificarse: los mismos flujos contra Supabase Auth real, y C12 de punta a punta (necesita una versión de producción).

## Spec de H-02 (crear mi tienda)

Spec en borrador: `specs/H-02.md`. Se redactó con la skill `nueva-historia` y se ajustó con las decisiones de Kevin.

Decisiones de Kevin:

- **Identificador:** se convierte en lugar de rechazarse (`Mi Tienda` → `mi-tienda`).
- **Rutas:** la tienda tiene rutas públicas y privadas, cada una con su restricción.
- **Tienda de ejemplo:** «Tienda Andina», con Ana como dueña; Beto sin tienda.
- **H-14:** es un formato de ejemplo y no se toca por ahora.

Decisiones de la IA, pendientes de confirmar:

1. **Una tienda por dueña en esta versión**, aplicada en la aplicación y sin migración. El modelo de datos ya admite varias; el PRD asume una sola sede.
2. **Mapa de rutas:** `/tienda/<identificador>` pública; `/tienda/nueva` con sesión; `/tienda/<identificador>/panel` solo para `duena`, `admin` y `vendedor`, y «no encontrada» para el resto.
3. **Datos públicos por función:** una migración agrega `tienda_publica(p_slug)`, que devuelve nombre e identificador de una sola tienda. La tabla `organizaciones` no se abre a visitantes, para que no se pueda listar.
4. **Conversión del identificador:** minúsculas, sin tildes, «ñ» a «n», lo demás a guion. Si el resultado queda fuera de 3 a 40 caracteres es un error; no se recorta.
5. **Identificador reservado:** `nueva`, porque choca con `/tienda/nueva`.

El backlog (H-02) quedó alineado con la spec: 16 criterios.

## Implementación de H-02 en modo demostración

Decisión de Kevin: por ahora no se toca la base de datos; se trabaja con los datos de ejemplo y las decisiones que pedirán cambios en la base se anotan en `docs/pendientes-base-de-datos.md`. Primero las pruebas, después levantar el servicio para validar.

- **Spec:** pasó a aprobada al iniciar las pruebas. Se agregó la regla 17 y el criterio C17 (con `DATOS_MODO=supabase`, crear tiendas todavía no está disponible). La migración de `tienda_publica`, el repositorio de Supabase y la prueba pgTAP quedaron como pendientes.
- **Rojo:** tres archivos de prueba nuevos sin módulo que cargar y cuatro fallos en `rutas.test.ts` (zona de panel).
- **Verde:** 169 pruebas unitarias, typecheck y lint sin errores, y 20 de 20 E2E en modo demostración.
- **Orden real:** las pruebas unitarias se escribieron antes del código; la E2E (`e2e/tienda.spec.ts`) se escribió después del código, así que no se vio fallar por la razón correcta.
- **Tropiezo:** la primera corrida de E2E dio error 500 en `/tienda/<identificador>` por un fallo del proceso de trabajo del servidor de desarrollo, que llevaba días abierto. Se reinició el servidor y pasaron todas, sin cambiar código.
- **Cambios a piezas de H-01:** `usuarioActual()` devuelve también el `id`; `conLimite` se exporta para reutilizarlo; `esRutaProtegida()` reconoce la zona de panel; el almacén en memoria guarda tiendas y membresías.

Sin verificar: C17 de punta a punta, el límite de 10 segundos en el navegador y todo lo que depende de Supabase.

## H-02: el aviso «sin Supabase» deja de ser criterio

Decisión de Kevin: lo que solo describe «todavía no, hasta tener la base» no es un criterio de aceptación ni va al backlog, porque desaparece al integrar la base de datos.

- Se quitaron de `specs/H-02.md` la regla 17 y el criterio C17. La spec queda con 22 reglas y 16 criterios, igual que el backlog. Las reglas 18 a 23 pasaron a ser 17 a 22.
- El contenido pasó a una sección «Limitación temporal» de la spec y a `docs/pendientes-base-de-datos.md`.
- El aviso en pantalla y su prueba unitaria se conservan, ya sin el nombre de criterio.
- Vale para las historias siguientes: las limitaciones temporales van en esa sección y en la lista de pendientes.

Las menciones a «regla 17» y «C17» de la entrada anterior se refieren a la numeración previa a este cambio.

## H-03: spec aprobada y pruebas en rojo

Kevin aprobó `specs/H-03.md` y pidió las pruebas. También dictó el flujo que se repetirá en cada historia; quedó en `docs/flujo-de-trabajo.md`, con lo que la IA propuso agregar.

- **Decisiones de la IA en la spec, aprobadas con ella:** el rol `duena` no se asigna; la persona queda agregada sin invitación; un `vendedor` no ve el equipo; el criterio «el vendedor ve los pedidos» del backlog pasó a «entra al panel con su rol», porque los pedidos llegan con H-10.
- **Pruebas escritas antes del código:** tres archivos unitarios y una E2E (`e2e/equipo.spec.ts`), a diferencia de H-02, donde la E2E se escribió después.
- **Rojo:** 26 pruebas del repositorio fallan porque faltan los métodos, dos archivos no cargan porque faltan sus módulos y las 9 E2E fallan. Las 169 pruebas anteriores siguen en verde.
- **Corrección a una prueba:** la primera corrida de E2E fallaba por una razón equivocada. El enlace «Equipo» se confundía con el enlace a la dirección de la tienda, que contenía la palabra «equipo». Se cambió el identificador de prueba y se pidió coincidencia exacta.
- **Cambio de diseño respecto a la spec inicial:** el equipo tiene su propio contrato (`RepositorioEquipo`) en lugar de sumarse a `RepositorioTiendas`, para no tocar las pruebas de H-02.

No se escribió código de producción.

## H-03 · Código mínimo y verde (pasos 5 y 6)

- **Código:** `lib/tiendas/equipo.ts`, `lib/tiendas/servicio-equipo.ts`, métodos de equipo en el repositorio y el almacén en memoria, pantalla `/tienda/<identificador>/panel/equipo` con sus acciones, `components/ui/selector.tsx` y `components/tiendas/formulario-miembro.tsx`.
- **Verde:** `npm test` 249 pruebas, typecheck y lint sin errores, E2E 29 de 29.
- **Error real que destapó la E2E de C12:** al enviar un formulario con la sesión vencida, `proxy.ts` redirigía la petición de la acción de servidor y el navegador mostraba «This page couldn't load». Ahora el proxy deja pasar las acciones de servidor y es la acción la que envía a iniciar sesión. Afecta también a los formularios de H-02 (es el hallazgo T2 de su reporte), que no tienen prueba propia de este caso.
- **Correcciones a las pruebas E2E, hechas al programar:**
  - El rol de una fila se comprueba con el valor del selector; comprobar el texto de la fila habría pasado siempre, porque el selector contiene todas las opciones.
  - El selector «Rol de <correo>» se confundía con el botón «Cambiar el rol de <correo>»; ahora se busca con coincidencia exacta.
- **Pendiente:** revisión adversarial de las pruebas (paso 7). Sin commit.

## H-02 · Decisiones de la revisión de pruebas, aplicadas (paso 8)

- **Decisión de la persona dueña del producto:** atender T1, T2, T3, T4, T5, T7, T8 y T10; ignorar T6, T9, T11, T12 y T13; aceptar las seis sugerencias de las preguntas. Sin orden fijado: se aplicó por gravedad.
- **Pruebas nuevas:** 10 unitarias y 5 E2E. Solo una falló antes de tocar el código (el límite para toda la operación); las demás cubren huecos de algo que ya funcionaba.
- **Cambios en el producto:** `crearTienda` usa un solo límite de 10 segundos para las dos consultas. La spec H-02 cambió en las reglas 8 y 18.
- **Sin atender del todo:** T4 pedía ver también el mensaje de fallo de C13 en pantalla; no se hizo porque exige código solo para pruebas.
- **Verde:** 259 unitarias, 34 E2E, typecheck y lint.
- Detalle en `docs/revisiones/revision-tests-H-02.md`.

## H-03 · Revisión adversarial de las pruebas (paso 7)

- El subagente `revisor-adversarial-tests` devolvió 8 hallazgos (2 altos) y 5 preguntas. Reporte con casillas en `docs/revisiones/revision-tests-H-03.md`.
- No se aplicó nada: falta la decisión (paso 8).

## H-03 · Decisiones de la revisión, documentación y cierre (pasos 8 a 10)

- **Decisión de la persona dueña del producto:** atender T1, T2, T3, T4, T6, T7 y T8. T5 y las cinco preguntas quedaron sin marcar: no se tocaron.
- **Supuesto de la IA:** T1 dependía de la pregunta 1, que no tenía respuesta. Se aplicó su sugerencia (basta «no encontrada» al cambiar un rol o quitar sin permiso), porque era la recomendación escrita en T1. Cambió la spec H-03 (regla 4 y C6), no el comportamiento. Queda por confirmar.
- **Pruebas nuevas:** 17 unitarias y 2 E2E. Solo las de avisos fallaron antes del código, porque el módulo no existía; las demás cubren huecos de algo que ya funcionaba.
- **Cambio en el código:** los avisos de la pantalla del equipo pasaron de `app/` a `lib/tiendas/avisos-equipo.ts`, como funciones puras. La clave `permiso` se quitó: no podía mostrarse.
- **Verde:** 276 unitarias, 36 E2E, typecheck y lint.
- **Documentación:** `docs/tecnica/H-03-equipo-de-la-tienda.md`, con tres diagramas Mermaid y las tablas por función. Los diagramas no se vieron dibujados.
- Sin commit.

## H-03 · Preguntas de la revisión, respondidas

- Las cinco se aceptaron con su sugerencia. Cambios: criterio C16 (un admin se quita a sí mismo) en la spec y el backlog con su prueba unitaria, una comprobación más en la E2E de C3 (el admin ve el enlace «Equipo») y un punto nuevo en los pendientes de base de datos. T5 sigue sin decidir.
- 277 pruebas unitarias en verde. La E2E «C1, C3 y C4» de equipo falló una vez al correr todo el archivo en paralelo y pasó tres veces seguidas sola: queda como posible prueba inestable.

## Specs de H-04, H-05 y H-07 (paso 1, tarea de la sesión 4)

- **Pedido:** tres historias de tipos distintos, con una prueba definida por criterio y sin programar.
- **Elegidas:** H-04 gestionar productos (cambia datos), H-05 catálogo con búsqueda (consulta) y H-07 carrito (algo puede salir mal). Doce criterios y doce pruebas definidas en cada una.
- **Datos:** el catálogo de ejemplo de «Tienda Andina» (seis productos) lo propuso la IA. Los precios y el stock son ficticios y hay que cambiarlos por los reales.
- **Decisiones de la IA por confirmar:** precio guardado en céntimos; categorías en lista cerrada; un producto se retira, no se borra; el catálogo vive en la página pública de la tienda; el carrito exige sesión y se guarda en el servidor; el carrito usa el precio vigente y no reserva stock.
- **Diferencias con el backlog:** las tres specs tienen más criterios que el backlog, y H-05 deja fuera «preguntar al asistente» porque el asistente aún no existe. El backlog se alinea al aprobar.
- No se escribió código ni pruebas.

## La tienda de ejemplo pasa a llamarse «Andamio Sur»

- **Decisión de la persona dueña del producto:** la tienda de ejemplo deja de llamarse «Tienda Andina» y pasa a «Andamio Sur» (`andamio-sur`), un nombre ligado al rubro de equipos y materiales de construcción. Lo eligió entre cinco propuestas de la IA.
- **Qué cambió:** el nombre y el identificador en las specs H-02 a H-07, el backlog, la guía de uso, los pendientes de base de datos, los datos de ejemplo, `supabase/seed.sql` y su prueba, y las pruebas unitarias y E2E. El producto de ejemplo «Cemento Andino Tipo V» pasó a «Cemento Portland Tipo V».
- **Qué no cambió:** las entradas anteriores de esta bitácora y los reportes de `docs/revisiones/`, que conservan el nombre que tenía la tienda cuando se escribieron.
- **Verificación:** 277 pruebas unitarias, 36 E2E, typecheck y lint en verde.
- **Sin verificar:** `supabase/seed.sql` y su prueba pgTAP, porque no hay Supabase local.
- Sin commit.

## Segunda tienda de ejemplo y estabilidad de las E2E

- **Decisión de la persona dueña del producto:** «Ferretería El Maestro» deja de usarse como tienda de ejemplo, porque «Maestro» es una cadena real. El reemplazo, «Ferretería La Cantera» (`la-cantera`), lo eligió la IA entre los nombres propuestos antes; cambió en la spec H-02 y en las pruebas.
- **`.env.example` restaurado:** el README, la guía y `CLAUDE.md` lo nombran como referencia de las variables.
- **E2E con el servidor recién arrancado:** fallaban de forma intermitente, sobre todo en el equipo. Con un servidor ya abierto pasaban, y por eso no se había visto. Cambios en `playwright.config.ts`: 15 segundos de espera por comprobación, un calentamiento previo (`e2e/calentamiento.ts`) que visita cada ruta una vez, y dos pruebas en paralelo como máximo.
- **Causa no identificada:** con más pruebas en paralelo, algún clic en «Quitar» o «Cambiar» no surtía efecto. Con dos en paralelo pasó 36 de 36 en tres corridas seguidas. No se sabe si es solo carga del servidor de desarrollo o un defecto real que aparece bajo concurrencia.
- Rama local `cambio/nombre-tienda`, sin commit ni push.

## Guardarraíl determinista: «no dejar pruebas con .only»

- **Qué se pidió:** convertir la regla en una comprobación automática, con pruebas primero.
- **Rojo:** `tests/unit/guardarrailes/sin-only.test.ts` falló porque `lib/guardarrailes/sin-only.ts` no existía.
- **Qué se hizo:** función pura en `lib/guardarrailes/sin-only.ts`, script `scripts/guardarrailes.mts` (lee el diff contra la base, imprime `::error file=…,line=…::` y termina con código 1) y workflow `.github/workflows/guardarrailes.yml` en cada `pull_request`, con `permissions: contents: read` y la base del PR por variable de entorno.
- **Decisiones de la IA, por confirmar:**
  1. La regla no estaba en `CLAUDE.md`; se agregó en «Tus reglas (S1)».
  2. Solo se reportan las marcas en líneas agregadas por el PR, no las que ya existían.
  3. El script recibe la base como argumento y valida su forma, para que un dato del PR no se lea como opción de git.
  4. `tsconfig.json` incluye ahora `**/*.mts` y `allowImportingTsExtensions`, para que el script pase por typecheck.
- **Límites conocidos:** no interpreta expresiones regulares literales ni el código dentro de `${}` en una plantilla; no ve archivos nuevos sin `git add`.
- **Sin verificar:** el workflow no ha corrido en GitHub; el script se probó en local (códigos 0, 1 y 2).

