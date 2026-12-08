# About: experiencia en Home Power — Documento de diseño

Fecha: 2026-12-08. Sigue a `2026-12-07-about-expedientes-design.md` (las fichas por proyecto).

## 1. Intención

La sección 04 ABOUT muestra hoy solo mis proyectos personales. Quiero sumar mi trabajo en Home Power Colombia con cifras reales de mis commits en los repos de la empresa, sin revelar clientes ni lo que hice en detalle: de cada frente solo se cuenta en una línea qué hace el sistema.

Los datos tienen que sobrevivir a mi salida de la empresa. Cuando pierda el acceso de la cuenta de GitHub de la empresa, las fichas deben seguir mostrando lo mismo. Por eso las cifras se guardan como contenido del sitio y no se piden a GitHub en vivo.

## 2. Metas, no metas y lo que sería un fracaso

Metas:

- Un bloque "Home Power" en About, encima de los proyectos personales, con un resumen breve y dos fichas: **Identidad y accesos** y **ERP sobre Odoo**.
- Cada ficha con las mismas cifras que las fichas personales: commits, líneas agregadas y borradas, calendario, áreas, lenguajes y tests por línea de código.
- Un script local que saca esas cifras con mi sesión de la cuenta de la empresa y las escribe en un JSON del repo.
- El período se cierra a mano al irme ("Jul 2026–hoy" pasa a "Jul 2026–Mar 2028") y el calendario cubre toda la estadía.

No metas:

- Actualización automática. El script se corre a mano de vez en cuando y una última vez antes de irme.
- Fichas para Comercio o Plataforma y CI. Se decidió mostrar solo los dos frentes.
- Tocar `portfolio-api`. La API no sabe nada de Home Power.

Sería un fracaso, aunque funcione:

- Que el repo público (`bmunoz-dev/portfolio`, PUBLIC) o el sitio muestren un nombre de repo, de la organización de GitHub, de un cliente o de un producto interno, un mensaje de commit, un hash, una ruta de archivo o un número de historia de usuario. Esto incluye este documento, el plan y cualquier test: todos se commitean en el repo público, así que ninguno escribe esos nombres. Tampoco escriben el login de la cuenta de la empresa; dicen "la cuenta de la empresa".
- Que una credencial de la empresa salga de mi máquina: ni en el repo, ni en el servidor, ni en CI.
- Que las fichas digan "hoy" o "activo" con cifras de una foto vieja.

## 3. Enfoques considerados

1. **Foto local con un script (elegido).** Un script corrido en mi máquina con el token de la cuenta de la empresa lee mis commits y escribe un JSON con solo cifras agregadas, que se commitea. Persiste al irme, no expone credenciales y no depende de la API. Las cifras quedan fijas entre corridas.
2. **En vivo desde `portfolio-api`.** Descartado: deja un token de la empresa en mi servidor personal y copia datos de repos privados a mi base. Además, al revocarse la cuenta las fichas quedan congeladas o vacías.
3. **Cifras escritas a mano.** Descartado: también persiste, pero sin calendario, áreas ni lenguajes, y se ve pobre al lado de las fichas personales.

## 4. Lo que ve el usuario

```
04 ABOUT
[foto] párrafo principal          párrafos
── HOME POWER · JUL 2026–HOY ───────────────────
 Resumen de la experiencia (uno o dos renglones)
 [Identidad y accesos]   [ERP sobre Odoo]
── PROYECTOS PERSONALES ────────────────────────
 [Nexus Soft] [andERP] [Portafolio] [Portfolio API]
```

Las fichas de Home Power usan la misma tarjeta que las personales, con estas diferencias:

- No son enlaces: no hay drop ni caso público. No suben al pasar el cursor.
- La tira muestra el nombre del frente y, en lugar del repo, "Privado · 3 repos" o "Privado · 1 repo".
- Debajo del nombre, la línea que describe el frente (ver 6).
- Junto al número grande dice "commits · {N} PRs" en lugar de "commits · 16 sem". Nunca muestra ACTIVO ni "último commit hace…". En su lugar, en el pie: "Datos al 8 dic 2026" (la fecha de la foto).
- No tienen estado de carga ni de sin conexión: los datos están en el HTML desde el servidor.

El título del bloque toma la empresa y el período del contenido. Mientras no haya fecha de fin dice "JUL 2026–HOY"; con fecha de fin, "JUL 2026–MAR 2028".

### Calendario según el largo del período

El período va del inicio en la empresa hasta la fecha de fin o, si no hay, hasta la fecha de la foto.

- **Hasta 26 semanas: por días.** La cuadrícula de 7 filas de hoy, con una columna por semana y tantas columnas como semanas tenga el período (las fichas personales tienen 16).
- **Más de 26 semanas: por semanas.** Una columna por mes y una fila por semana. Las semanas van de lunes a domingo y cada una pertenece al mes en que cae su lunes, así que una semana nunca se parte y cada mes tiene 4 o 5 filas. Cada celda suma los commits de esa semana.

En los dos casos los niveles de color (0 a 4) se calculan en la web a partir de los conteos, con la misma escala `HEAT` del sitio.

## 5. Datos

### `content/work-stats.json` (lo genera el script, no se edita a mano)

Es igual para los dos idiomas. Solo cifras y fechas; ningún nombre propio de la empresa salvo los `id` de frente, que son genéricos.

```json
{
  "generatedAt": "2026-12-08T15:00:00.000Z",
  "groups": [{
    "id": "identity",
    "repos": 3,
    "prs": 19,
    "commits": 53,
    "additions": 0,
    "deletions": 0,
    "days": [{ "date": "2026-08-14", "count": 3 }],
    "areas": { "code": 0, "tests": 0, "docs": 0, "styles": 0, "config": 0 },
    "languages": [{ "ext": "ts", "lines": 0 }]
  }, { "id": "erp", "...": "..." }]
}
```

`days` lleva solo los días con commits, en la zona `America/Bogota`. `languages` trae hasta seis extensiones, de mayor a menor. El esquema (zod) vive en `src/content/schemas.ts` y se valida al leer, como el resto del contenido.

### `content/{es,en}/work.json` (texto, se edita a mano)

```json
{
  "company": "Home Power Colombia",
  "start": "2026-07",
  "end": null,
  "summary": "…",
  "groups": [
    { "id": "identity", "name": "Identidad y accesos", "description": "Servicios de autenticación, autorización y gestión de usuarios que comparten las aplicaciones de la empresa." },
    { "id": "erp", "name": "ERP sobre Odoo", "description": "Módulos a medida sobre Odoo para la operación de proyectos y ventas." }
  ]
}
```

El orden de las fichas es el de `groups` en este archivo. Si un `id` de texto no tiene cifras en `work-stats.json`, o al revés, la lectura del contenido falla al construir el sitio, igual que cualquier contenido inválido. El `summary` parte del texto de la entrada v1.0 del Changelog, sin repetirlo tal cual.

## 6. El script: `scripts/work-stats.mjs`

Se corre con `GH_TOKEN=$(gh auth token -u <cuenta de la empresa>) pnpm work-stats`. El token sale de `gh` en mi máquina; el script no lo guarda ni lo imprime.

Lee la lista de frentes y repos de `scripts/work-stats.local.json`, que está en `.gitignore` porque el repo es público. Si no existe, el script falla con un mensaje que muestra el formato esperado:

```json
{
  "author": "<login>",
  "owner": "<org>",
  "groups": { "identity": ["<repo>", "<repo>", "<repo>"], "erp": ["<repo>"] }
}
```

Por cada repo de cada frente:

1. Lista los PRs cuyo autor es `author`, en todos los estados (abiertos, fusionados y cerrados). Ver las cifras de referencia en la sección 6.1.
2. Por cada PR, lista sus commits y se queda con los de `author` (el login vinculado por GitHub) que no son merges (más de un padre). Los commits se identifican por sha y no se repiten dentro del frente, aunque aparezcan en varios PRs. Los squash merges de la rama principal no se cuentan: repiten el trabajo de los commits del PR.
3. Pide los archivos de cada commit (REST, un pedido por commit) y los clasifica con las reglas de `portfolio-api/src/activity/projects/classify.ts`, copiadas al script. Diferencia: `.xml` cuenta como código y como lenguaje `xml`, porque en Odoo las vistas son XML.
4. Agrega por frente: commits, PRs, líneas agregadas y borradas (solo de archivos que cuentan), commits por día, áreas (líneas agregadas) y lenguajes.

Una regla de autor sola: cuenta el commit si GitHub lo vincula al login `author`. No se usa el correo del autor (a diferencia de la API), porque todos mis commits en esos repos ya vienen vinculados a la cuenta.

Escribe `content/work-stats.json` y muestra en la terminal un resumen por frente (repos, PRs y commits) para revisarlo antes de commitear. Los nombres de repos, shas, mensajes y rutas nunca salen del proceso: no se escriben en el JSON, en caché ni en logs.

### 6.1 Cifras de referencia

El 2026-12-08 la primera corrida del script dio 53 commits en 19 PRs y 3 repos para Identidad y accesos, y 22 commits en 10 PRs y 1 repo para ERP sobre Odoo. El conteo a mano previo daba 38 en ERP porque no descartaba los merges: 16 de esos commits son merges de sincronización con la rama de desarrollo, que el script deja fuera a propósito (paso 2). Una corrida posterior debe dar esas cifras o más.

### 6.2 La primera foto y el merge

Solo yo puedo correr el script: el agente no tiene acceso a los repos y sus nombres no están escritos en ningún lado. El plan se detiene cuando el script y la web están listos. Yo creo `scripts/work-stats.local.json`, corro `pnpm work-stats`, reviso el resumen y commiteo `content/work-stats.json`. Recién ahí se fusiona. No se publica un JSON con cifras inventadas.

Las pruebas y los fixtures de e2e (`e2e/fixtures/content`) usan sus propios `work.json` y `work-stats.json` con cifras de ejemplo. Esos archivos nunca salen en el sitio real.

### 6.3 Guardia contra nombres

Un test lee una lista de nombres prohibidos desde un archivo ignorado (`scripts/work-stats.denylist.local.txt`) y busca esos nombres en `content/`, `docs/`, `scripts/` y en el HTML construido. Si el archivo no existe, el test se salta: corre solo en mi máquina y nunca publica la lista. El script de la foto corre esa misma revisión sobre el JSON que acaba de escribir.

## 7. Web

- `About.tsx` lee `work.json` y `work-stats.json` (en el servidor, con `src/content/read.ts`) y arma los dos bloques con sus subtítulos. El bloque de proyectos personales sigue igual, con `ProjectsPanel`.
- La parte visual de la ficha (tira, cifras, calendario, áreas, pie) sale de `ProjectsPanel.tsx` a un componente de presentación compartido. `ProjectCard` lo envuelve en el `Link` con datos en vivo y la ficha de trabajo en un `article`, con datos estáticos.
- El calendario recibe los conteos y el rango de fechas, y decide entre la vista por días y la vista por semanas (ver 4).
- Textos nuevos en `src/i18n/dictionaries/{es,en}.json`: subtítulos del bloque, "Privado · {n} repos", "commits · {n} PRs", "Datos al {fecha}" y el resumen para lectores de pantalla.

## 8. Tests

- El script: clasificación (incluido `.xml`), descarte de merges y de commits de otros autores, sin repetir shas entre PRs, días en `America/Bogota`, y que la salida no tenga ninguna clave ni valor fuera del esquema.
- El contenido: `work.json` y `work-stats.json` validan; un `id` sin pareja falla.
- El calendario: por días con 19 semanas, por semanas con 60 semanas, y que el período termina en `end` o en `generatedAt`.
- About: con fecha de fin, el título dice el período cerrado y no dice "hoy"; las fichas de trabajo no son enlaces y no muestran ACTIVO.

## 8.1 Cambios previos en el árbol de trabajo

Hay cambios sin commitear del resaltado de la radiografía del hero (`src/content/read.ts`, `read.test.ts`, `src/app/[lang]/page.tsx`, `src/components/hero/*`, `src/motion/hero/heroTimeline.ts`, `src/lib/xray-highlight*`). Esta función se construye encima de ellos sin tocarlos. Los commits de esta función solo incluyen sus propias líneas (en los archivos compartidos, staging por partes). Al terminar, esos cambios previos se revisan y se commitean aparte.

## 9. Decisiones mías (revisables)

- Inicio del período: `2026-07`, como dice el Changelog ("Jul 2026–hoy").
- Los `id` de frente son `identity` y `erp`.
- `.xml` cuenta como código en el script.
- Se cuentan los PRs en todos los estados, no solo los fusionados.
- Corte entre calendario por días y por semanas: 26 semanas. En la vista por semanas, cada semana (lunes a domingo) va al mes de su lunes.
- El script cuenta por login vinculado, sin correo.
- Sin foto real no se fusiona; las pruebas usan cifras de ejemplo propias.
- El documento, el plan y los tests no nombran repos, la organización, clientes ni la cuenta de la empresa; la guardia de nombres vive en un archivo ignorado.
- La ficha de trabajo muestra "Datos al {fecha}" para que nunca parezca en vivo.

## 10. Para quien lo construya

- Si el script es `.mjs` puro o TypeScript ejecutado con Node, y cómo se prueba con vitest.
- La regla exacta para los niveles de color, siempre que use la escala `HEAT` y quede igual en las dos vistas.
- La redacción final del `summary` y de los textos en inglés.
