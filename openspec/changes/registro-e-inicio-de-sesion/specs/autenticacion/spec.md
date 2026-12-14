# Spec Delta

## Purpose

Permite que una persona tenga una cuenta propia en TaskFlow AI: crearla con correo y contraseña, iniciar sesión y cerrarla, con mensajes de error claros y sin depender de Supabase durante el desarrollo.

## ADDED Requirements

### Requirement: Registro con correo y contraseña
El sistema MUST permitir que un visitante cree una cuenta con un correo y una contraseña válidos, y MUST dejarlo con la sesión iniciada sin pedirle que confirme el correo. El correo se identifica sin distinguir mayúsculas ni espacios en los extremos.

#### Scenario: Registro correcto
- **GIVEN** un visitante sin cuenta
- **WHEN** se registra con `ana@ejemplo.test` y `obra2026x`
- **THEN** se crea la cuenta, queda con sesión iniciada y llega a `/`

#### Scenario: El correo se normaliza
- **WHEN** un visitante se registra con `  Ana@Ejemplo.test `
- **THEN** la cuenta queda registrada como `ana@ejemplo.test`

#### Scenario: El servicio crea la cuenta pero no devuelve sesión
- **WHEN** el servicio de autenticación responde sin sesión
- **THEN** el registro no se da por bueno y la persona ve «No pudimos completar la operación. Inténtalo de nuevo.»

### Requirement: Validación del correo
El sistema MUST rechazar un registro o un inicio de sesión cuyo correo esté vacío o mal formado, MUST mostrar el error en el campo del correo y MUST NOT llamar al servicio de autenticación.

#### Scenario: Correo mal formado
- **WHEN** un visitante se registra con `juan@`, `juan.com` o `a b@c.com`
- **THEN** ve «Escribe un correo válido, por ejemplo nombre@dominio.com» en el campo del correo y no se crea la cuenta

#### Scenario: Correo vacío
- **WHEN** se envía el formulario de registro o el de inicio de sesión sin correo, o solo con espacios
- **THEN** ve «Escribe tu correo» en el campo del correo y no se llama al servicio de autenticación

#### Scenario: Correo demasiado largo
- **WHEN** un visitante se registra con un correo de más de 254 caracteres
- **THEN** ve «El correo es demasiado largo» y no se crea la cuenta

### Requirement: Regla de la contraseña al registrarse
El sistema MUST exigir al registrarse una contraseña de entre 8 y 72 caracteres con al menos una letra y un número. El máximo se mide en bytes UTF-8. La regla MUST validarse en el servidor y no se aplica al iniciar sesión.

#### Scenario: Contraseña que no cumple la regla
- **WHEN** un visitante se registra con `abc12`, `abcdefgh` o `12345678`
- **THEN** ve «Usa entre 8 y 72 caracteres, con al menos una letra y un número» en el campo de la contraseña y no se crea la cuenta

#### Scenario: Contraseña que supera los 72 bytes
- **WHEN** un visitante se registra con 40 «ñ» seguidas de un número
- **THEN** ve el mensaje de la regla y no se crea la cuenta

#### Scenario: La ñ y las tildes cuentan como letras
- **WHEN** un visitante se registra con `ññññññ12`
- **THEN** la contraseña se acepta

#### Scenario: Contraseña vacía al registrarse
- **WHEN** se envía el formulario de registro sin contraseña
- **THEN** ve «Escribe una contraseña» en el campo de la contraseña

### Requirement: Correo ya registrado
El sistema MUST NOT crear una segunda cuenta para un correo que ya tiene una, y MUST conservar la contraseña original de la cuenta existente.

#### Scenario: Registro con un correo existente en otras mayúsculas
- **GIVEN** que `ana@ejemplo.test` ya tiene cuenta
- **WHEN** alguien se registra con `Ana@Ejemplo.test` y otra contraseña
- **THEN** ve «No pudimos completar el registro. Si ya tienes una cuenta, inicia sesión.», no queda con sesión y la contraseña original sigue siendo la válida

### Requirement: Inicio de sesión
El sistema MUST permitir que una persona con cuenta inicie sesión con su correo y su contraseña. Cuando las credenciales no coinciden, MUST mostrar el mismo mensaje tanto si el correo no tiene cuenta como si la contraseña es incorrecta.

#### Scenario: Inicio de sesión correcto
- **GIVEN** una persona con cuenta y sin sesión
- **WHEN** inicia sesión con su correo y su contraseña
- **THEN** queda con sesión iniciada y llega a `/`

#### Scenario: Credenciales incorrectas
- **WHEN** alguien inicia sesión con una contraseña incorrecta, o con un correo sin cuenta
- **THEN** en ambos casos ve «Correo o contraseña incorrectos» y no queda con sesión

#### Scenario: Contraseña vacía al iniciar sesión
- **WHEN** se envía el formulario de inicio de sesión sin contraseña
- **THEN** ve «Escribe tu contraseña» en el campo de la contraseña y no se llama al servicio de autenticación

### Requirement: Cierre de sesión
El sistema MUST permitir que una persona con sesión la cierre desde su página de cuenta, y MUST dejar de reconocer esa sesión en el servidor.

#### Scenario: Cierre correcto
- **GIVEN** una persona con sesión en `/cuenta`
- **WHEN** pulsa «Cerrar sesión»
- **THEN** llega a `/` y la sesión anterior deja de ser válida

#### Scenario: La página de cuenta muestra quién tiene la sesión
- **WHEN** una persona con sesión abre `/cuenta`
- **THEN** ve el correo de su cuenta y el botón «Cerrar sesión»

#### Scenario: Falla el cierre de sesión
- **GIVEN** una persona con sesión y el servicio de autenticación caído
- **WHEN** pulsa «Cerrar sesión»
- **THEN** sigue en `/cuenta` y ve «No pudimos completar la operación. Inténtalo de nuevo.»

### Requirement: Fallo o demora del servicio de autenticación
Cuando el servicio de autenticación devuelve un error o no responde en 10 segundos, el sistema MUST mostrar un mensaje para reintentar sin detalle técnico y MUST NOT dejar a la persona con sesión.

#### Scenario: El servicio devuelve un error
- **WHEN** la persona se registra o inicia sesión y el servicio falla
- **THEN** ve «No pudimos completar la operación. Inténtalo de nuevo.» y no queda con sesión

#### Scenario: El servicio no responde
- **WHEN** la persona se registra o inicia sesión y el servicio no responde en 10 segundos
- **THEN** ve el mismo mensaje en lugar de quedarse esperando

#### Scenario: Sin detalle técnico
- **WHEN** el servicio falla con un mensaje interno
- **THEN** ese mensaje interno no aparece en la pantalla

#### Scenario: Configuración del entorno inválida
- **WHEN** la persona envía el formulario y la configuración del entorno no es válida
- **THEN** ve el mensaje para reintentar y no una página de error

### Requirement: Límite de intentos
Cuando el servicio de autenticación responde que se superó el límite de intentos, el sistema MUST pedir a la persona que espere en lugar de invitarla a reintentar.

#### Scenario: Demasiados intentos
- **WHEN** la persona se registra o inicia sesión y el servicio responde con el código 429
- **THEN** ve «Demasiados intentos. Espera unos minutos y vuelve a intentarlo.» y no queda con sesión

### Requirement: Presentación de los errores
El sistema MUST mostrar cada error de validación asociado a su campo y anunciarlo a los lectores de pantalla. Tras un error, MUST conservar el correo escrito y MUST NOT devolver la contraseña al formulario ni escribirla en los registros del servidor.

#### Scenario: Error asociado al campo
- **WHEN** el formulario vuelve con un error en la contraseña
- **THEN** el campo queda marcado como inválido y el mensaje está vinculado a ese campo

#### Scenario: Sin errores antes de enviar
- **WHEN** la persona abre el formulario
- **THEN** ningún campo muestra un error

#### Scenario: El correo se conserva y la contraseña no
- **WHEN** el formulario vuelve con un error
- **THEN** el campo del correo conserva lo escrito y el de la contraseña queda vacío

### Requirement: Modo demostración sin Supabase
Con los datos en modo `memoria` y la aplicación en desarrollo, el sistema MUST ofrecer registro, inicio y cierre de sesión sin Supabase, con las mismas reglas y mensajes, y MUST incluir dos cuentas de ejemplo. Las pantallas de registro e inicio de sesión MUST avisar de que es una demostración.

#### Scenario: Entrar con una cuenta de ejemplo
- **GIVEN** la aplicación en desarrollo y en modo `memoria`
- **WHEN** alguien inicia sesión con `ana@ejemplo.test` y `demo2026x`
- **THEN** queda con sesión iniciada y `/cuenta` muestra ese correo

#### Scenario: Registrar una cuenta nueva en la demostración
- **WHEN** un visitante se registra con un correo nuevo
- **THEN** la cuenta funciona hasta que el servidor se reinicia

#### Scenario: Aviso de demostración
- **WHEN** alguien abre `/login` en modo demostración
- **THEN** ve que es una demostración, las cuentas de ejemplo y que las cuentas nuevas se borran al reiniciar el servidor

#### Scenario: Las contraseñas no se guardan en claro
- **WHEN** se crea una cuenta en modo demostración
- **THEN** lo que queda guardado no contiene la contraseña en claro

### Requirement: Sesión de demostración no falsificable
En modo demostración, el sistema MUST reconocer una sesión solo si su identificador fue emitido por el servidor en ejecución, y MUST NOT permitir que el código del navegador lea la sesión.

#### Scenario: Cookie de sesión inventada
- **GIVEN** una cookie de sesión con un valor inventado
- **WHEN** la persona abre `/cuenta`
- **THEN** es enviada a iniciar sesión

#### Scenario: Sesión de un servidor ya reiniciado
- **GIVEN** una sesión abierta antes de reiniciar el servidor
- **WHEN** la persona abre `/cuenta`
- **THEN** es enviada a iniciar sesión

#### Scenario: Una sesión por navegador
- **WHEN** alguien inicia sesión con otra cuenta en el mismo navegador
- **THEN** la sesión anterior deja de ser válida

### Requirement: Sin inicio de sesión en producción sin Supabase
Con los datos en modo `memoria` y la aplicación en producción, el sistema MUST deshabilitar el registro y el inicio de sesión, para que una versión desplegada no tenga cuentas de contraseña conocida.

#### Scenario: Formularios deshabilitados
- **GIVEN** la aplicación en producción y en modo `memoria`
- **WHEN** alguien abre `/registro` o `/login`
- **THEN** ve «El inicio de sesión necesita DATOS_MODO=supabase» y los campos y el botón están deshabilitados

#### Scenario: Envío directo de un formulario
- **WHEN** alguien envía el registro o el inicio de sesión sin pasar por la pantalla
- **THEN** recibe el mismo aviso y no se crea ninguna cuenta ni sesión
