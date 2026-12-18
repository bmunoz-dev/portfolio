# Experiencia con varias empresas: diseño y pendientes

Fecha: 2026-12-17 · Tamaño: cambio mediano

## Intención

La sección de experiencia de About solo podía mostrar una empresa (Home Power Colombia). El dueño quiere sumar más
experiencias laborales. La primera que se suma es **Samtur Travel Agency**, donde trabaja como freelance en **iTea**,
el ERP de la agencia. Quiere que se vea igual que Home Power: bloque propio, filas por área con commits y su página
de detalle.

Exploración visual: `design/experiencia-multiple.html`. Se eligió la variante B ("actual + índice"), sin marcar ninguna
empresa como "actual".

## Qué se hizo

### Modelo de contenido

`content/{es,en}/work.json` pasó de un solo trabajo a una lista:

```json
{
  "jobs": [
    { "company": "…", "role": "…", "kind": "Freelance", "start": "YYYY-MM", "end": null, "until": "YYYY",
      "summary": "…", "groups": [{ "id": "…", "name": "…", "description": "…" }] }
  ],
  "previous": [
    { "company": "…", "role": "…", "start": "YYYY-MM", "end": "YYYY-MM", "summary": "…", "highlights": ["…"] }
  ]
}
```

- `jobs`: los bloques con números, en el orden de la página. `role` y `kind` son opcionales. Cuando están, se muestran
  bajo el nombre ("Desarrollador de software · Freelance"). Home Power no los lleva y se ve como antes.
- Los ids de área son únicos entre todos los trabajos, porque cada uno nombra una página (`/[lang]/work/<id>`).
- `previous`: trabajos anteriores sin números. Se listan bajo "Experiencia anterior" como un índice que se abre con
  `<details>`, sin JavaScript. Hoy está vacío, así que la lista no se muestra.
- `getWork(lang)` devuelve `{ jobs, previous }`. Cada trabajo conserva la forma de antes (`WorkView`), así que la
  página de detalle no cambió. `workAreas()` da todas las áreas en orden, con su número global: 01 y 02 son de
  Home Power, 03 es iTea.

### Estadísticas

- `pnpm work-stats` ahora toma el periodo de cada trabajo y acepta dos fuentes por área en
  `scripts/work-stats.local.json`:
  - una lista de repos: los commits de mis PRs, por la API de GitHub (como hasta ahora);
  - `{ "git": "<clon local>", "emails": [...] }`: los commits con esos correos en un clon local. Es para trabajo
    subido directo a la rama, como iTea, que tiene un solo PR.
- `content/work-stats.json` tiene el área `itea`: 389 commits sin merges, 1 PR, 1 repo, de mayo a diciembre de 2026.

### CV

`cv/{es,en}.json` suma Samtur ("Freelance · May 2026 – actual"), con una viñeta. Para que siga cabiendo en una página:

- se acortó la última viñeta de Home Power;
- se acortó la de la API del Portafolio en español;
- el padding de las secciones bajó de 3,4 a 3,2 mm;
- `meta` pasó a ser opcional en `build-cv.mjs`.

### Las dos cifras de commits

El sitio muestra **389**: commits sin merges, igual que se cuentan en Home Power. El CV dice **413 de 437**: todos los
commits del repo, incluidos los merges, igual que la línea de Nexus Soft. Las dos son ciertas. Si se cambia una
regla, conviene cambiar las dos.

## Cambios del 18 dic 2026

- **Sin fechas en el sitio.** Los bloques de About y la ficha de cada área ya no muestran el periodo del trabajo. El sitio cuenta qué se hizo, no el calendario. `start` y `end` siguen en `work.json` porque delimitan el calendario de actividad y los commits que cuenta `pnpm work-stats`. Samtur queda con `start: "2026-01"` y `end: null` para contar los 389 commits del repo: el contrato terminó en junio de 2026, pero 303 commits son de julio a diciembre, y con `end: "2026-06"` el sitio mostraría 86. El índice de `previous` sí muestra periodos. Está vacío, así que hoy no se ve.
- **Fechas reales en el CV.** Samtur aparece como "Medellín · híbrido · Ene–jun 2026", y como freelance en la viñeta. El perfil del CV ya no habla solo del trabajo actual. Las dos versiones siguen cabiendo en una página.
- **Hero y API.** `whoami.data.experience` dejó de nombrar una empresa: ahora dice "Backend para empresas y proyectos propios" ("Backend for companies and my own projects"). Se cambió igual en `content/<lang>/hero.json`, en `e2e/fixtures/content/<lang>/hero.json` y en `portfolio-api/src/profile/content/<lang>.ts`.
- **Caso escrito de iTea.** `content/work/{es,en}/itea.mdx` describe qué es iTea y qué resuelve para la agencia.
- **Config local.** `scripts/work-stats.local.json` (en la máquina de bmunoz) ya tiene la entrada `itea`, que apunta al clon local y reproduce los 389 commits del snapshot.

## Pendientes resueltos el 18 dic 2026

- **Fecha de snapshot.** `pnpm work-stats` corrió completo: los datos quedan al 18 dic 2026 en las tres áreas. Para eso se corrigió cómo se cuentan los PRs en un clon local: antes contaba los merges hechos con mis correos y ahora cuenta los PRs que traen commits míos, sin importar quién los fusionó. El PR #1 de iTea salió de mi rama y lo fusionó otra persona, así que con la regla anterior quedaba en 0.
- **Logros con cifras.** No se publican. Ventas registradas, facturas emitidas o tiempos de la agencia son datos internos del cliente. El caso de iTea describe lo que hace el sistema, no los números de la agencia.
- **Sin información sensible de iTea.** Ni el sitio ni el CV nombran el repo, su organización, los correos de los commits, clientes, montos ni incidentes. El nombre del repo, su organización y la cuenta de los commits están en la denylist local, y `no-company-names.test.ts` los busca en el código, el contenido y el build.
- **Redacción.** El dueño decidió no decir que desarrolló la mayor parte de iTea. El sitio y el CV dicen que participó en su desarrollo y nombran lo que hizo: parte del backend, la lógica de facturación con Siigo, QA funcional y visual y corrección de bugs. El CV no menciona cifras de commits de iTea.
- **Flujos de iTea.** `itea.flows.json` (es/en) explica tres recorridos a nivel de uso: registrar una venta, facturar en Siigo y desactivar a un usuario. No se agregaron pantallas, porque dibujarlas sin datos reales no suma a lo que ya dicen los flujos.
- **Pruebas en iTea.** El dato de líneas de test por línea de código se recalcula en cada snapshot. No necesita nada aparte.

## Pendiente

- **Experiencia anterior.** Si hay trabajos anteriores a 2026 sin números, van en `previous` de `work.json`. Hace falta que el dueño diga cuáles.
