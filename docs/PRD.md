# PRD · TaskFlow AI · Equipos y materiales de construcción (nombre de la tienda por definir)

> Versión 0.2 · 2026-12-11

## Historial de cambios
| Versión | Fecha | Cambio |
|---|---|---|
| 0.1 | 2026-12-11 | Primera versión, redactada a partir de `docs/research.md`. `docs/notas-producto.md` estaba vacío: lo que no sale del research figura como supuesto en la sección 7. |
| 0.2 | 2026-12-11 | Se incorporan las notas de producto: rubro (equipos y materiales de construcción), molestias del cliente y tareas del asistente. Entran al alcance el alquiler de equipos, el tiempo estimado de entrega y las cotizaciones. La calculadora de cantidad baja de prioridad. |

## 1. Problema

La tienda vende equipos y materiales de construcción (mezcladoras, andamios, carretillas y similares) a empresas constructoras, maestros de obra y contratistas (notas de producto). Hoy, al comprar, a ese cliente le molesta:

1. Llegar a la tienda y que no haya stock.
2. No encontrar con facilidad los productos.
3. Que no haya entrega a la obra cuando la compra es de último momento.
4. Que no haya opciones de préstamo o alquiler de equipos.

El research confirma el contexto. La tienda compite en línea con home centers que la superan en catálogo, cobertura y crédito corporativo: Sodimac ofrece más de 25,000 productos en su programa Venta Empresa, con retiro en tienda y ejecutivos asignados. Según el research, esas cadenas operan con procesos estandarizados que resultan lentos cuando un maestro de obra necesita resolver una duda urgente o armar una lista mixta de materiales desde su celular. Además, la venta a empresas necesita cotización y transferencia: aplicar una comisión de tarjeta de 3.44% a un pedido de S/ 40,000 cuesta S/ 1,376 solo en comisión (research, fuente: Riqra).

El problema que resuelve TaskFlow AI: que el cliente sepa, antes de ir a la tienda o de quedarse sin material en obra, si hay stock, cuándo le llega, si el equipo se puede alquilar y cuánto le costaría, con un asistente que responde solo con datos reales de la tienda y nunca inventa ni asume.

Tamaño del mercado en línea de equipos y materiales de construcción en Perú: (sin dato). Mercado de alquiler de equipos de construcción en Perú (tamaño, tarifas, competidores): (sin dato; el research no lo cubre).

## 2. Usuarios y trabajos por hacer (JTBD)

| Usuario | Rol en el sistema | Trabajo por hacer |
|---|---|---|
| Maestro de obra o contratista | `cliente` | «Cuando me falta un material o un equipo en plena obra, quiero saber si hay stock y cuándo me llega a la obra, para no parar el trabajo.» |
| Maestro de obra o contratista | `cliente` | «Cuando necesito un equipo solo por unos días, quiero saber si lo puedo alquilar y en qué condiciones, para no comprar algo que usaré poco.» |
| Comprador de empresa constructora (con RUC) | `cliente` | «Cuando preparo una compra para la obra, quiero una cotización clara y pagar por transferencia, para aprobarla en mi empresa y recibir factura.» |
| Dueña o dueño de la tienda | `duena` | «Cuando abro mi tienda en línea, quiero publicar mi catálogo y ver mis pedidos, para vender sin depender solo del mostrador.» |
| Administrador de la tienda | `admin` | «Cuando cambia un precio, el stock o un plazo de entrega, quiero actualizarlo en un solo lugar, para que la web y el asistente digan lo mismo.» |
| Vendedor de mostrador | `vendedor` | «Cuando el asistente no puede resolver un caso, quiero recibirlo con un resumen, para no hacer repetir al cliente.» |

Los JTBD de cliente se derivan de las molestias de las notas. El JTBD escrito en las notas («necesito un regalo para una fecha cercana…») es el ejemplo de la plantilla y no corresponde a este negocio: no se usó.

Frecuencia de compra, ticket promedio propio y proporción entre maestros y empresas de esta tienda: (sin dato).

## 3. Alcance

Primera versión (MVP), dentro de la web del producto. Entre paréntesis, la molestia de la sección 1 que atiende.

1. **Tiendas multi-tenant.** Cada tienda es una organización con sus miembros y roles; nadie ve datos de otra tienda.
2. **Catálogo con stock visible** (molestias 1 y 2). Productos con categoría, precio, stock y unidad de despacho; búsqueda y filtro por categoría.
3. **Alquiler de equipos, informativo** (molestia 4). La tienda marca qué equipos se alquilan y con qué condiciones (tarifa y plazo mínimo que ella misma registra). El cliente y el asistente lo ven; la solicitud de alquiler se deriva a un vendedor.
4. **Entrega a obra con tiempo estimado** (molestia 3). La tienda configura sus plazos de entrega; el catálogo, el pedido y el asistente muestran el tiempo estimado. También hay retiro en tienda.
5. **Carrito y pedido** con despacho a obra o retiro en tienda.
6. **Cotización.** El cliente convierte su carrito en una cotización con productos, cantidades, precios, total y vigencia, para presentarla en su empresa; luego puede convertirla en pedido.
7. **Pedido de empresa**: RUC, razón social y dirección de obra; pago por transferencia con constancia adjunta que un vendedor confirma a mano.
8. **Gestión de pedidos** por la tienda (estados) y seguimiento por el cliente.
9. **Asistente de ventas y soporte en el chat de la web**, que (según las notas):
   - muestra el stock y el precio reales de los productos, mediante herramientas y nunca de memoria;
   - muestra el tiempo estimado de entrega;
   - indica si un equipo tiene opción de alquiler o préstamo y sus condiciones;
   - ayuda con cotizaciones: arma la lista a partir de lo que escribe el cliente y genera la cotización;
   - no inventa ni asume: si no tiene el dato, lo dice y ofrece derivar;
   - responde dudas técnicas citando las fichas técnicas de la tienda (RAG);
   - informa el estado de un pedido;
   - deriva a una persona, con resumen, en solicitudes de alquiler, reclamos de garantía, pedidos de crédito o descuento por volumen, y planos o metrados complejos (research, hoja de ruta).
10. **Calculadora de cantidad** para materiales que cubren área (prioridad baja).

## 4. Fuera de alcance

Explícitamente fuera de esta versión:

- **Agente por WhatsApp.** El research lo señala como el canal natural del rubro, pero la API oficial tiene costo por mensaje (S/ 0.0998 por mensaje de servicio tras los primeros 1,000 gratuitos al mes; research, fuente: SentryOpen) y políticas propias de Meta. Queda para una versión posterior.
- **Notas de voz, fotos de listas y lectura automática (OCR) de constancias de pago.** La constancia se adjunta y la revisa una persona.
- **Pasarelas de pago integradas** (Culqi, Izipay, Niubiz, Mercado Pago) y cobro con tarjeta en línea.
- **Comprobantes electrónicos SUNAT** (boleta, factura) y **Guía de Remisión Electrónica**. La tienda los emite con su sistema actual. El pedido solo guarda los datos que ese sistema necesita.
- **Cálculo de detracciones (SPOT) y percepciones.**
- **Gestión completa del alquiler**: reserva con calendario, contrato, garantía, devolución y cobro del alquiler. En esta versión el alquiler es informativo y lo cierra un vendedor.
- **Flete por peso cúbico, zonificación de reparto y seguimiento del transporte en tiempo real.** El tiempo de entrega es una estimación que configura la tienda; el costo de envío lo confirma la tienda.
- **Inventario multialmacén, punto de venta físico y sincronización con un ERP** (Odoo u otro).
- **Listas de precios por cliente, líneas de crédito y descuentos automáticos por volumen.** Esos casos se derivan a una persona.
- **Recuperación automática de carritos abandonados.**
- **Marketplace entre tiendas**: cada tienda vende solo su catálogo.

## 5. Métricas de éxito

Los objetivos son propuestas para el piloto, no datos de mercado; se confirman con la dueña del negocio. El research recomienda un piloto acotado de tres semanas que audite la tasa de resolución, las alucinaciones y el consumo de mensajes.

| Métrica | Cómo se mide | Línea base | Objetivo propuesto (piloto de 3 semanas) |
|---|---|---|---|
| Tasa de resolución del agente | Conversaciones cerradas sin derivación ni reclamo / total de conversaciones | (sin dato) | ≥ 60% |
| Respuestas con dato inventado | Respuestas con precio, stock o especificación que no coincide con la tienda, sobre una muestra auditada | (sin dato) | 0 en la muestra |
| Derivaciones con resumen útil | Derivaciones que el vendedor atiende sin volver a preguntar lo ya dicho / total de derivaciones | (sin dato) | ≥ 90% |
| Pedidos creados desde el chat | Pedidos cuyo carrito armó el agente / total de pedidos | (sin dato) | ≥ 20% |
| Cotizaciones generadas | Cotizaciones creadas desde el carrito o el chat, por semana | (sin dato) | Medir línea base |
| Consultas de stock, entrega y alquiler resueltas | Consultas de esos tres tipos respondidas con dato real sin derivar / total de esas consultas | (sin dato) | ≥ 80% |
| Conversión del carrito | Pedidos creados / carritos con al menos un producto | (sin dato) | Medir línea base |

Referencias orientativas del research (provienen de materiales comerciales de proveedores, no de promedios independientes, y se refieren a WhatsApp, no al chat web): responder en menos de dos segundos captura hasta el 78% de los cierres; un caso publicado por VTEX reporta 72% de interacciones gestionadas con IA y un CSAT de 85%. No se usan como objetivo.

## 6. Requisitos no funcionales (medibles)

| Requisito | Métrica | Umbral |
|---|---|---|
| Rendimiento del chat | Primer token, P95 | < 2 s |
| Rendimiento del catálogo | LCP en móvil, P75 | < 2.5 s |
| Aislamiento entre tiendas | Tablas con datos de negocio que tienen `organizacion_id`, RLS activo y prueba pgTAP de aislamiento | 100% |
| Fidelidad del agente | Respuestas del conjunto de evals con precio, stock, tiempo de entrega o condición de alquiler que no proviene de una herramienta | 0 |
| Respuestas técnicas con respaldo | Respuestas técnicas del conjunto de evals que citan una ficha de la tienda, o declaran que no hay ficha | 100% |
| Derivación a persona | Casos de alquiler, garantía, crédito, descuento por volumen o planos del conjunto de evals que terminan en derivación | 100% |
| Costo del modelo | Gasto mensual en proveedores de modelos | S/ 0 (planes gratuitos) |
| Degradación por cuota agotada | Tiempo hasta responder con el modelo de respaldo o con un mensaje claro | < 5 s, sin error sin manejar |
| Pruebas sin red | Pruebas automatizadas que llaman a un modelo real | 0 |
| Secretos | Hallazgos de gitleaks en el repositorio | 0 |
| Accesibilidad | Criterios WCAG 2.1 nivel AA en catálogo, carrito y chat (navegación por teclado, foco visible, contraste) | 0 fallas críticas en la revisión |
| Disponibilidad | Respuestas correctas de `/api/salud` en el periodo del piloto | ≥ 99% |

## 7. Riesgos y supuestos

### Riesgos
| Riesgo | Efecto | Mitigación |
|---|---|---|
| El agente recomienda un producto técnico equivocado (por ejemplo, un adhesivo o un calibre eléctrico incorrecto; research) | Daño al cliente y a la confianza | RAG con cita obligatoria, precio y stock solo por herramientas, evals antes de publicar, derivación a persona |
| Datos del catálogo inconsistentes (códigos, unidades, precios) | El agente automatiza errores de cotización (research, hoja de ruta) | Validación de unidad de despacho y rendimiento al cargar productos; depurar antes de indexar fichas |
| La cuota del plan gratuito del modelo se agota | El chat deja de responder | Modelo de respaldo y mensaje claro; el catálogo y el pedido funcionan sin el agente |
| El tiempo estimado de entrega no se cumple | El cliente para la obra y pierde confianza | Mostrarlo siempre como estimación configurada por la tienda; la tienda lo actualiza; medir reclamos en el piloto |
| Las condiciones de alquiler cambian y la web queda desactualizada | El asistente informa una tarifa vieja | Una sola fuente (el producto); el cierre del alquiler lo hace un vendedor |
| El cliente espera el canal WhatsApp | Menor uso del chat web | Medir en el piloto; WhatsApp es candidato para la siguiente versión |
| El pedido se confunde con un comprobante válido | Riesgo tributario: la GRE es obligatoria desde el 1 de julio de 2026 para la mayoría de traslados (research) | El pedido indica que el comprobante y la guía los emite la tienda aparte |
| Operaciones afectas a detracción (umbral general de S/ 700 con IGV incluido; research) | El comprador de empresa puede perder el crédito fiscal si no deposita | Fuera de alcance del cálculo; debe revisarlo quien lleva la contabilidad de la tienda |

Este documento no es asesoría tributaria: las reglas de SUNAT citadas vienen del research y deben verificarse con un contador.

### Supuestos (por confirmar)
1. La tienda tiene una sola sede y un solo almacén. Las notas hablan de «las tiendas» sin precisar cuántas.
2. «Préstamos o alquileres» significa alquilar equipos de la tienda. Si «préstamo» se refiere a crédito o financiamiento para comprar, cambia el alcance.
3. La tienda sí ofrecerá alquiler de algunos equipos y entrega a obra; las notas los mencionan como molestias del cliente, no como servicios que hoy existan.
4. El alquiler es informativo en esta versión y lo cierra un vendedor.
5. El tiempo estimado de entrega lo configura la tienda (no se calcula por ruta ni por zona).
6. El asistente vive en el chat de la web, no en WhatsApp.
7. El pago es por transferencia o billetera con constancia adjunta, confirmada a mano.
8. La tienda ya emite sus comprobantes y guías con otro sistema.
9. Los objetivos de la sección 5 son propuestas iniciales.
10. Un solo precio por producto.

## 8. Fuentes del research

`docs/notas-producto.md`: rubro, clientes, molestias y tareas del asistente.

`docs/research.md` nombra sus fuentes en el texto, sin enlaces. Las usadas en este PRD:

- Riqra: ticket promedio por medio de pago, participación de Yape y ejemplo de comisión en un pedido de empresa.
- SentryOpen (análisis a noviembre de 2026): tarifa de mensajes de servicio de WhatsApp Business API en Perú.
- Similarweb (octubre de 2026) y BisonAgents: posición de Sodimac, Promart y Ferropolis.
- VTEX (caso de estudio comercial): cifras de conversión y CSAT del flujo en WhatsApp.
- SUNAT, según lo recoge el research: GRE obligatoria y umbrales de detracción.

Pendiente: agregar al research los enlaces de cada fuente para poder verificarlas.
