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

## Pendientes para completar la información

1. **Config local de estadísticas.** En la máquina que tenga `scripts/work-stats.local.json`, agregar en `groups` la
   entrada `"itea": { "git": "<ruta al clon>", "emails": [...] }` con los correos de los commits de iTea. Sin eso,
   `pnpm work-stats` falla. Hacer `git pull` en el clon antes de correrlo.
2. **Denylist de nombres.** En esta máquina no está `scripts/work-stats.denylist.local.txt`, así que
   `no-company-names.test.ts` se omitió. Si "Samtur" o "iTea" están en la denylist, hay que sacarlos, porque ahora son
   nombres públicos a propósito. El dueño y el nombre del repo no se publican y deben seguir en la denylist.
3. **Fecha de snapshot.** Los números de iTea se calcularon el 17 dic 2026, pero el snapshot sigue diciendo "Datos al
   8 dic 2026". No cambia nada: el último commit de iTea es del 1 dic. La próxima corrida completa de
   `pnpm work-stats` deja una sola fecha.
4. **Caso escrito de iTea.** `/[lang]/work/itea` hoy solo muestra cifras. Falta `content/work/{es,en}/itea.mdx`
   (problema, decisiones, resultado). Opcionalmente, también `itea.flows.json` e `itea.screens.json`, como en
   identidad. Las specs del repo de iTea (`docs/specs/`: ventas, pasajeros, facturación en Siigo, migraciones) sirven
   de base.
5. **Fecha de inicio en Samtur.** Se usó mayo de 2026, el mes del primer commit. Confirmar si la contratación empezó
   antes.
6. **Modalidad y ciudad en Samtur.** El CV solo dice "Freelance". Falta saber si es remoto, presencial o híbrido, y
   desde dónde.
7. **Logros concretos de Samtur.** El resumen dice qué es iTea, pero no qué cambió para la agencia: tiempos, ventas
   registradas, facturas emitidas. Con datos reales se pueden sumar al resumen o al caso escrito.
8. **Redacción.** Confirmar "Desarrollé la mayor parte de iTea" (413 de 437 commits; otra persona hizo 24).
9. **Hero y API.** `content/<lang>/hero.json` (`whoami.experience: "Home Power, desde jul 2026"`) y el perfil del CV
   solo nombran Home Power. Si se quiere nombrar también a Samtur, hay que cambiar el hero junto con
   `portfolio-api/src/profile/content/<lang>.ts` y `e2e/fixtures/content/<lang>/hero.json`, que deben seguir iguales.
10. **Experiencia anterior.** Si hay trabajos anteriores a 2026 sin números, van en `previous` (empresa, cargo,
    periodo cerrado, resumen y, si se quiere, logros).
11. **Pruebas en iTea.** La página muestra 0,02 líneas de test por línea de código. Es un dato real del repo (la suite
    cubre solo funciones puras del frontend). Si eso cambia, se actualiza solo en el próximo snapshot.
