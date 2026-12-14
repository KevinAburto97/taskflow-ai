# Flujo de trabajo por historia

Los pasos que se repiten en cada historia de usuario de TaskFlow AI, del backlog al código probado y documentado. Se armó con lo que se hizo en H-01 y H-02 y se aplica desde H-03.

Regla general: **un paso no empieza hasta que el anterior terminó**, y hay tres momentos en que decide la persona, no la IA (marcados con «Decide Kevin»).

## Resumen

| # | Paso | Quién | Qué queda |
|---|---|---|---|
| 1 | Escribir la spec | IA, con `/nueva-historia H-XX` | `specs/H-XX.md` en borrador |
| 2 | Aprobar la spec | **Decide Kevin** | Spec aprobada y backlog alineado |
| 3 | Escribir las pruebas | IA | Pruebas unitarias y E2E, sin código de producción |
| 4 | Correr las pruebas y verlas fallar | IA | La evidencia del rojo |
| 5 | Programar lo mínimo | IA | Código en `lib/`, `app/` y `components/` |
| 6 | Correr todo y validar | IA, y Kevin en el navegador | Pruebas, typecheck, lint y E2E en verde |
| 7 | Revisión adversarial de las pruebas | Subagente `revisor-adversarial-tests` | Reporte en `docs/revisiones/` |
| 8 | Decidir y aplicar la revisión | **Decide Kevin**; aplica la IA | Reporte con decisiones y pruebas corregidas |
| 9 | Documentar | IA | `docs/tecnica/H-XX-….md` con diagramas y tablas |
| 10 | Cerrar la historia | IA; el commit lo **decide Kevin** | Bitácora, pendientes, README y guía al día |

## Los pasos

### 1. Escribir la spec
- Con la skill `/nueva-historia H-XX`, a partir de la historia del backlog.
- La spec lleva contexto, reglas del negocio, contrato de datos, interfaces, criterios de aceptación (C1, C2… con los de error marcados), fuera de alcance y cómo se prueba.
- Mientras no haya base de datos: lo que solo describe «todavía no, hasta tener la base» va en una sección «Limitación temporal», nunca como regla ni como criterio, y los cambios que pedirá la base se anotan en `docs/pendientes-base-de-datos.md`.
- La IA lista aparte las decisiones que tomó por su cuenta, para confirmarlas.
- No se escribe código ni pruebas en este paso.

### 2. Aprobar la spec · Decide Kevin
- Kevin revisa las decisiones, pide cambios o aprueba.
- Opcional, para historias grandes o delicadas: pasar la spec por el subagente `revisor-adversarial` antes de aprobarla. Critica criterios vagos, cosas que no se pueden verificar y casos de error que faltan.
- Al aprobar: la spec pasa a «aprobada» y la historia del backlog se alinea con ella (mismos criterios, misma numeración).

### 3. Escribir las pruebas
- Una prueba por cada criterio de aceptación, con el número del criterio en el nombre (`C4 · …`).
- **Unitarias y E2E, las dos antes del código.** En H-02 la E2E se escribió después y no se vio fallar; no se repite.
- Las unitarias cubren la lógica: esquemas, servicio con repositorio falso y repositorio en memoria. Las E2E cubren lo que solo se ve en la aplicación: redirecciones, cookies, respuestas 404 y mensajes en pantalla.
- Cada criterio que dice «no se crea nada» o «nada cambia» comprueba el estado después, no solo el mensaje.
- Las E2E registran sus propias cuentas y datos: el servidor conserva la memoria entre corridas.

### 4. Correr las pruebas y verlas fallar
- `npm test` y `npm run test:e2e`.
- Deben fallar **por la razón correcta**: porque el código no existe, no por un error de la propia prueba. En H-03 una E2E fallaba por un selector ambiguo; se corrigió antes de programar.
- Se guarda la salida: es la «evidencia del rojo» que pide la plantilla de PR.

### 5. Programar lo mínimo
- Solo lo necesario para que las pruebas pasen. La lógica va en funciones de `lib/` y `app/` solo las llama.
- Si al programar hace falta cambiar el comportamiento, primero cambia la spec y su prueba.
- Por ahora, solo contra los datos de ejemplo en memoria; la base de datos no se toca.

### 6. Correr todo y validar
- `npm test`, `npm run typecheck`, `npm run lint` y `npm run test:e2e`, todo en verde.
- Levantar el servicio (`npm run dev`) para que Kevin valide el flujo en el navegador.
- Si las E2E fallan de forma rara en páginas nuevas, reiniciar el servidor de desarrollo antes de buscar el error en el código.

### 7. Revisión adversarial de las pruebas
- Con el subagente `revisor-adversarial-tests`, de solo lectura.
- Busca criterios sin prueba, pruebas que no pueden fallar, pruebas que comprueban otra cosa y límites sin probar.
- El resultado se guarda como reporte en `docs/revisiones/revision-tests-H-XX.md`, con una recomendación por hallazgo y, en la columna «Decisión», las casillas `[ ] Atender` y `[ ] Ignorar` más una columna «Orden» para fijar la prioridad.

### 8. Decidir y aplicar la revisión · Decide Kevin
- Kevin marca con una `x` la casilla de cada hallazgo (`[x] Atender` o `[x] Ignorar`), numera el orden si quiere priorizar y responde las preguntas del reporte. Lo que quede sin marcar no se toca.
- La IA aplica lo aceptado y vuelve a correr el paso 6.
- Una prueba nueva que falle puede destapar un error real: se corrige el código, no la prueba.

### 9. Documentar
- `docs/tecnica/H-XX-<nombre>.md`: diagramas Mermaid del flujo y una tabla por archivo con qué recibe, qué devuelve y qué errores da cada función.
- Va **después** del paso 8, para que describa el código final y no haya que rehacerla.

### 10. Cerrar la historia
- `docs/BITACORA_IA.md`: qué propuso la IA, qué se aceptó o descartó y por qué.
- `docs/pendientes-base-de-datos.md`: revisar que la sección de la historia esté completa.
- `README.md` (tabla de estado) y `docs/guia-de-uso.md` (pantallas nuevas y cómo probarlas).
- Commit y PR: solo cuando Kevin lo decida. Cada historia va en su propia rama; nunca se hace push a `main`.

## Qué se agregó a la lista original

La lista de Kevin tenía siete pasos. Se mantienen todos; se agregaron estos:

| Agregado | Por qué |
|---|---|
| Paso 2, aprobar la spec | Ya se hacía, pero no estaba escrito. Sin aprobación, las pruebas se escriben contra algo que puede cambiar |
| Alinear el backlog al aprobar | Si no, el backlog y la spec dicen cosas distintas, como pasó con el C17 de H-02 |
| E2E antes del código (paso 3) | En H-02 se escribió después y nunca se vio fallar |
| Fallar «por la razón correcta» (paso 4) | Un rojo causado por la propia prueba no demuestra nada |
| Typecheck y lint (paso 6) | Las pruebas pueden pasar con errores de tipos; el CI los corre igual |
| Validar en el navegador (paso 6) | Ya se hacía en H-02 |
| Paso 8, decidir y aplicar la revisión | El reporte no sirve si nadie decide. El de H-02 estuvo sin decisiones hasta después de empezar H-03 |
| Documentar después de la revisión | Para no documentar algo que la revisión va a cambiar |
| Paso 10, cerrar | Bitácora, pendientes, README y guía se venían actualizando, pero sin un paso que lo recuerde |

No sobra ningún paso de la lista original.

## Estado por historia

| Historia | 1-2 Spec | 3-4 Pruebas en rojo | 5-6 Código en verde | 7 Revisión | 8 Decisiones | 9 Documentación | 10 Cierre |
|---|---|---|---|---|---|---|---|
| H-01 | Hecho | Hecho | Hecho | Hecho, con el revisor anterior | Hecho | Hecho | Sin commit |
| H-02 | Hecho | Hecho, salvo la E2E | Hecho | Hecho | Hecho | Hecho y ajustado tras decidir | Sin commit |
| H-03 | Hecho | Hecho | Hecho | Hecho | Hecho; queda sin decidir T5 | Hecho | Sin commit |
| H-04 | Spec en borrador, falta aprobarla | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente |
| H-05 | Spec en borrador, falta aprobarla | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente |
| H-07 | Spec en borrador, falta aprobarla | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente | Pendiente |
