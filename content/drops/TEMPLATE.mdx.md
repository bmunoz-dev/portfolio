# Guía para escribir un drop

Este archivo es solo una guía: no se publica ni tiene ruta. Para crear un drop, copia uno de los existentes (por ejemplo `anderp.mdx`) en `content/drops/es/` y en `content/drops/en/` con el mismo nombre de archivo en ambos idiomas (el nombre sin `.mdx` es el slug de la URL).

## Frontmatter

- `order`: número que define el orden en la página (1, 2, 3…).
- `status`: `coming-soon` mientras no esté listo, `published` cuando se pueda leer el caso completo.
- `kind`: `case-study` o `side-project`.
- `title`: título del drop.
- `summary`: resumen de una línea que aparece en la tarjeta.
- `metric` (opcional): `value` y `label`, por ejemplo `value: "−63%"` y `label: latencia`.
- `stack` (opcional): lista de tecnologías, por ejemplo `[NestJS, PostgreSQL]`.
- `links` (opcional): `repo` y/o `demo` con la URL completa.

## Orden de las secciones del cuerpo

1. Problema
2. Arquitectura (diagrama)
3. Decisiones y trade-offs
4. Resultados (métricas)
5. Stack
6. Links (repo, demo)

Mantén el mismo orden y la misma estructura en español e inglés: un test de paridad falla el build si los slugs no coinciden.
