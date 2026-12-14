---
name: nueva-historia
description: Convierte un ticket en una spec specs/H-XX.md con contexto, reglas, contrato de datos y criterios Given/When/Then. No escribe código.
---

# /nueva-historia

Recibes un ticket: `$ARGUMENTS`

1. Lee `CLAUDE.md` y los archivos de `specs/` para respetar el formato y el número siguiente (`H-01`, `H-02`...).
2. Crea `specs/H-XX.md` con estas secciones:
   - **Contexto**: qué problema resuelve y para quién.
   - **Reglas**: restricciones del negocio y de `CLAUDE.md` que aplican.
   - **Contrato de datos**: campos, tipos y validaciones (qué entra y qué sale).
   - **Criterios de aceptación**: al menos tres en formato Given / When / Then.
3. No escribas código, no crees migraciones, no toques `app/`.
4. Termina mostrando la spec y preguntando si se aprueba.
