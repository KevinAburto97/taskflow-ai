# Spec Delta

## Purpose

Define qué rutas de TaskFlow AI exigen sesión, a dónde se envía a quien no la tiene y cómo vuelve a su destino después de iniciar sesión, sin que un enlace pueda llevarlo a otro sitio.

## ADDED Requirements

### Requirement: Las rutas protegidas exigen sesión
El sistema MUST enviar a iniciar sesión a quien abre una ruta protegida sin sesión, recordando la ruta a la que iba con sus parámetros de consulta. Las rutas protegidas son `/cuenta` y `/tienda/nueva`, incluidas las que cuelgan de ellas.

#### Scenario: Visitante sin sesión
- **WHEN** un visitante abre `/cuenta` o `/tienda/nueva` por su URL
- **THEN** es enviado a `/login?siguiente=` seguido de esa ruta codificada, por ejemplo `/login?siguiente=%2Fcuenta`

#### Scenario: Ruta que cuelga de una protegida
- **WHEN** un visitante sin sesión abre `/cuenta/datos`
- **THEN** es enviado a iniciar sesión

#### Scenario: Ruta parecida que no es protegida
- **WHEN** un visitante sin sesión abre `/cuentas` o `/tienda/demo`
- **THEN** no es enviado a iniciar sesión por esta regla

#### Scenario: Rutas públicas
- **WHEN** un visitante sin sesión abre `/`, `/login`, `/registro` o `/api/salud`
- **THEN** la ruta responde sin pedir sesión

#### Scenario: Persona con sesión
- **WHEN** una persona con sesión abre `/cuenta`
- **THEN** ve la página

### Requirement: Regreso a la ruta de origen
Después de iniciar sesión o registrarse, el sistema MUST llevar a la persona a la ruta protegida desde la que llegó. Si no venía de ninguna, MUST llevarla a `/`.

#### Scenario: Vuelve después de iniciar sesión
- **GIVEN** un visitante que fue enviado a `/login?siguiente=%2Fcuenta`
- **WHEN** inicia sesión
- **THEN** llega a `/cuenta`

#### Scenario: Vuelve después de registrarse
- **GIVEN** un visitante en `/registro?siguiente=%2Fcuenta`
- **WHEN** se registra
- **THEN** llega a `/cuenta`

#### Scenario: Sin ruta de origen
- **WHEN** una persona inicia sesión desde `/login` sin ruta de origen
- **THEN** llega a `/`

#### Scenario: El enlace entre formularios conserva el destino
- **GIVEN** un visitante en `/login?siguiente=%2Fcuenta`
- **WHEN** sigue el enlace para crear una cuenta
- **THEN** llega a `/registro` con el mismo destino

### Requirement: Destino de redirección seguro
El sistema MUST aceptar como destino solo una ruta interna: empieza con `/`, no empieza con `//` y no contiene barras invertidas ni caracteres de control. Cualquier otro valor MUST ignorarse y el destino es `/`. Aplica al inicio de sesión y al registro.

#### Scenario: Destino en otro sitio
- **WHEN** la persona inicia sesión o se registra con `siguiente=https://otro-sitio.test`
- **THEN** llega a `/` y no al otro sitio

#### Scenario: Destino con doble barra
- **WHEN** la persona inicia sesión con `siguiente=//otro-sitio.test`
- **THEN** llega a `/`

#### Scenario: Destino con barra invertida o salto de línea
- **WHEN** la persona inicia sesión con un destino que contiene `\` o un salto de línea
- **THEN** llega a `/`

#### Scenario: Destino interno con parámetros
- **WHEN** la persona inicia sesión con `siguiente=/cuenta?pestana=datos`
- **THEN** llega a `/cuenta?pestana=datos`

### Requirement: La sesión se comprueba en cada página protegida
Cada página protegida MUST comprobar la sesión en el servidor por su cuenta, además de la comprobación previa de la ruta, y MUST NOT confiar en datos del navegador para decidir el acceso.

#### Scenario: Sesión que parece existir pero no es válida
- **GIVEN** un navegador con una cookie de sesión que el servidor no reconoce
- **WHEN** la persona abre `/cuenta`
- **THEN** es enviada a `/login?siguiente=%2Fcuenta`

#### Scenario: El servicio de sesión no responde
- **WHEN** no se puede comprobar la sesión de quien abre una ruta protegida
- **THEN** se le trata como sin sesión y la ruta sigue cerrada

### Requirement: Página protegida que aún no existe
Una ruta declarada como protegida MUST exigir sesión aunque su página todavía no esté construida.

#### Scenario: Ruta de una historia futura
- **WHEN** un visitante sin sesión abre `/tienda/nueva`, cuya página se construye en otra historia
- **THEN** es enviado a iniciar sesión
