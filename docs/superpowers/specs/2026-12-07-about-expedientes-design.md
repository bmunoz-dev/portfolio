# About "Expedientes": la actividad de cada proyecto — Documento de diseño

Fecha: 2026-12-07. Preview: `docs/superpowers/specs/assets/about-commits.html` (dirección 4).

## 1. Intención

La sección 04 ABOUT deja de mostrar la cuadrícula general de contribuciones de GitHub y muestra una ficha por proyecto. Cada ficha cuenta cuánto trabajé en ese proyecto en las últimas 16 semanas, cuándo, de qué tipo fue el trabajo y en qué partes del código quedaron las líneas. GitHub suma todo en una sola cuadrícula; aquí cada proyecto va por separado.

## 2. Lo que no se muestra

Nunca se muestra el mensaje, el hash ni el scope de un commit. El mensaje solo se lee en el servidor para sacar el tipo (`feat`, `fix`, `docs`, `test`, otros) y se descarta: no se guarda en la base de datos ni sale en la respuesta. Los commits de otras personas no cuentan.

## 3. Lo que ve el usuario

Arriba, el párrafo principal de About a la izquierda y los demás párrafos a la derecha. Debajo, cuatro fichas en una cuadrícula de 2 × 2 (una columna bajo 900 px), en este orden: Nexus Soft, andERP, Portafolio y Portfolio API.

Cada ficha es un enlace al drop del proyecto (Portfolio API enlaza al drop del portafolio) y sube 2 px al pasar el cursor. Tiene una tira clara con el nombre y el repositorio, y debajo:

- El número de commits en grande, con "commits · 16 sem" y, si hubo un commit en los últimos 3 días, la marca ACTIVO; si no, "último hace N días".
- Las líneas agregadas y borradas.
- Un calendario de 16 semanas × 7 días con la escala de color del sitio.
- "Líneas escritas en": barras para código, tests, docs, estilos y config, con su porcentaje.
- Hasta cuatro lenguajes por extensión con su porcentaje, y la cifra "tests por línea de código" (líneas de tests ÷ líneas de código).

Mientras carga, las fichas tienen la misma altura con guiones en lugar de cifras y el calendario vacío. Si la API no responde, cada ficha muestra la nota de sin conexión sobre el calendario atenuado. Si la respuesta viene de una copia vieja, la tira dice EN CACHÉ.

## 4. API: `GET /activity/projects` en `portfolio-api`

Vive en el módulo `activity`, junto a `/activity`, y comparte su token de GitHub, su caché de 6 horas, la espera corta de 1,5 s, el enfriamiento tras un fallo y la regla de errores: si no hay copia guardada y GitHub falla, responde 503; si hay una copia vieja y la actualización falla, la sirve con `stale: true`.

Los proyectos están en una constante del código (`id`, `owner/name`). Un commit cuenta si su correo de autor está en `COMMIT_AUTHOR_EMAILS` o si GitHub lo vincula a una cuenta de `GITHUB_USERNAME` o `COMMIT_AUTHOR_LOGINS` (listas separadas por comas, sin distinguir mayúsculas). La cuenta atrapa los commits con correo noreply y los squash merges hechos en github.com. Las dos variables de autores son opcionales: sin correos, se cuenta solo por cuenta. No van en el código porque son datos personales.

Por cada proyecto, la actualización pide a la API GraphQL de GitHub el historial de la rama principal desde el inicio de la ventana: fecha de autoría, primera línea del mensaje, líneas agregadas y borradas, correo del autor y la cuenta de GitHub vinculada. Deja fuera los merges (repiten las líneas de los commits que traen), filtra por autor, clasifica el tipo y guarda solo `{ sha, at, type, additions, deletions, files? }` en la tabla `project_snapshots` (una fila por proyecto, `payload` jsonb, `fetched_at`). El `sha` solo sirve para no volver a pedir los archivos del mismo commit.

Los archivos de cada commit (necesarios para áreas y lenguajes) salen de la API REST, un pedido por commit. Como un commit no cambia, se piden una sola vez: la actualización conserva los `files` ya guardados y, al terminar, completa los que falten en segundo plano, de a 4 pedidos a la vez y hasta 1000 por actualización. Si ese relleno se corta (un reinicio, un deploy), la siguiente lectura que encuentre commits sin `files` lo retoma, como mucho una vez cada 5 minutos. La respuesta nunca espera esa parte.

Reglas de clasificación de archivos (en el servidor):

- No cuentan: `.agents/`, `.claude/`, `.specify/`, `.cursor/`, `drizzle/meta/`, lockfiles y carpetas `dist/`, `build/`, `.next/`, `out/`.
- Tests: `*.spec.*`, `*.test.*`, `*.e2e.*` y carpetas `test/`, `tests/`, `e2e/`, `__tests__/`.
- Docs: `.md`, `.mdx`, `.txt` y la carpeta `docs/`.
- Estilos: `.css`, `.scss`.
- Código: `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.sql`, `.py`, `.prisma`.
- Config: el resto.

Los días se cuentan en la zona `America/Bogota`. La ventana son 112 días que terminan hoy.

Respuesta:

```json
{
  "windowDays": 112,
  "projects": [{
    "id": "nexus-soft",
    "repo": "dbnexus69/nexus_soft",
    "commits": 227,
    "lastCommitAt": "2026-12-07T16:56:25Z",
    "additions": 106900,
    "deletions": 44300,
    "days": [{ "date": "2026-08-18", "count": 0, "level": 0 }],
    "types": { "feat": 0, "fix": 0, "docs": 0, "test": 0, "other": 0 },
    "areas": { "code": 0, "tests": 0, "docs": 0, "styles": 0, "config": 0 },
    "languages": [{ "ext": "tsx", "lines": 37515 }],
    "detailedCommits": 227
  }],
  "fetchedAt": "2026-12-07T21:00:00.000Z",
  "stale": false
}
```

`additions` y `deletions` suman los archivos que cuentan en los commits con detalle y los totales de GitHub en los que aún no lo tienen. `areas` y `languages` cuentan líneas agregadas. `languages` trae hasta seis extensiones, de mayor a menor.

## 5. Web

`About.tsx` muestra la intro y el componente cliente `ProjectsPanel`, que pide `/activity/projects` cuando la sección entra en pantalla y reintenta una vez cuando el estado del sistema vuelve a estar en línea, como el panel anterior. La lista de fichas (id, nombre por idioma y drop) está en la web, así las fichas tienen nombre aunque la API no responda; los datos se cruzan por `id`.

El panel de contribuciones (`ActivityPanel`), `activity-stats` y `getActivity` dejan de usarse y se borran con sus pruebas. El endpoint `/activity` sigue en la API porque alimenta el estado de GitHub en `/status`.

## 6. Tests

- API: clasificación de tipos y archivos; el servicio (copia fresca, copia vieja, 503 sin copia, filtro por correo y por cuenta, días en Bogotá, `files` conservados entre actualizaciones, relleno en segundo plano y su reanudación al leer); el cliente GitHub con `fetch` simulado; e2e del endpoint.
- Web: el esquema y `getProjectActivity`; `ProjectsPanel` en carga, listo y sin conexión; e2e que reemplaza las pruebas del panel de actividad.
