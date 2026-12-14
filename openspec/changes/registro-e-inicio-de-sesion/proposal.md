# Proposal

## Why

TaskFlow AI no tenía cuentas: nada se podía asociar a una persona, así que no se podía crear una tienda, confirmar un pedido ni pedir atención de un vendedor. La historia H-01 del backlog resuelve eso y es la primera de la que dependen casi todas las demás.

Este cambio se documenta después de implementarlo. El comportamiento ya existe en la rama `historia/h-01-registro-inicio-sesion` y su contrato detallado está en `specs/H-01.md`; aquí se registra como capacidades de OpenSpec para que las historias siguientes partan de una descripción vigente.

## What Changes

- Una persona puede crear una cuenta con correo y contraseña, iniciar sesión y cerrarla.
- Los errores tienen mensajes fijos: correo mal formado, contraseña débil, correo ya registrado, credenciales incorrectas, servicio caído o lento y demasiados intentos.
- Las rutas protegidas exigen sesión y, al iniciar sesión, devuelven a la persona a donde iba.
- La redirección después de iniciar sesión solo acepta rutas internas.
- Sin Supabase, en desarrollo, la aplicación funciona en modo demostración con cuentas de ejemplo guardadas en memoria.
- En producción sin Supabase, el inicio de sesión queda deshabilitado.

## Capabilities

### New Capabilities

- `autenticacion`: registro, inicio y cierre de sesión con correo y contraseña; reglas de validación, mensajes de error y modo demostración sin Supabase.
- `acceso-a-rutas`: qué rutas exigen sesión, a dónde se envía a quien no la tiene, el regreso a la ruta de origen y la protección contra redirecciones a otros sitios.

### Modified Capabilities

Ninguna: el proyecto todavía no tenía capacidades registradas.

## Impact

- **Pantallas nuevas:** `/registro`, `/login` y `/cuenta`.
- **Rutas protegidas:** `/cuenta` y `/tienda/nueva`. Cada historia posterior agrega las suyas.
- **Configuración:** Supabase Auth no debe exigir la confirmación del correo, en local y en el proyecto alojado.
- **Datos:** sin migraciones; las cuentas las administra Supabase Auth. En modo demostración viven en la memoria del servidor.
- **Pruebas:** las pruebas de punta a punta recorren el registro y el inicio de sesión en modo demostración, sin Docker.
- **Historias que dependen de esto:** H-02, H-08, H-11, H-17, H-18, H-21 y H-24.
- **Pendiente de verificar:** los mismos flujos contra Supabase Auth real.
