# MATERIAL como cintas de logos — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar la matriz de MATERIAL por dos cintas horizontales de baldosas con logo, nombre y marcas de uso, que se desplazan solas en sentidos opuestos.

**Architecture:** `Material.tsx` sigue siendo un componente de servidor que reparte los grupos de `stack.json` en dos cintas; cada cinta renderiza su lista dos veces (la segunda copia `aria-hidden` e `inert`) y el bucle es una animación CSS. Un componente cliente pequeño, `TapeToggle`, pausa y reanuda las dos cintas. Los logos viven en un módulo local con trazados SVG de Simple Icons.

**Tech Stack:** Next.js 16 (App Router), React 19, CSS Modules, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-material-cintas-design.md`

## Global Constraints

- Estilo brutalista del sitio: borde duro de 2px (`var(--line)`), sin esquinas redondeadas, sin sombras suaves (se conserva el brillo de `.markWork` que ya existe), fondo `var(--paper)`.
- Colores de marca iguales a los de hoy: `work` = `var(--acc)`, `projects` = `var(--ink)`, `studies` = borde 2px `var(--ink-2)`.
- Etiquetas de uso: las de `dict.material.usedIn` (DESARROLLO REAL / PROYECTOS PROPIOS / SENA en español; REAL-WORLD DEV / OWN PROJECTS / SENA en inglés).
- Nunca años ni duraciones en la sección.
- Con `prefers-reduced-motion: reduce`: sin animación, sin copia duplicada, baldosas en grilla que envuelve.
- Logos monocromos con `fill="currentColor"`, sin dependencia nueva en `package.json`.
- Cada clave nueva o borrada del diccionario se cambia en `en.json` y `es.json` a la vez.
- Se conservan `id="material"`, `data-cursor="explore"`, `SectionHeader` con `num="02"`, y los atributos `data-material-item` / `data-material-usage`.
- No se hacen commits sin que bmunoz lo pida: el árbol de trabajo tiene cambios ajenos sin commitear (entre ellos `Material.tsx`, que pasó de `num="03"` a `num="02"`; ese cambio se conserva).

## Review Focus

- **Una tecnología nueva en `stack.json` sin logo:** debe mostrarse con el glifo de respaldo (sus tres primeras letras en mayúsculas), no romper el render. Test en Task 1.
- **Lector de pantalla:** debe oír cada tecnología una sola vez; la copia del bucle no puede exponerse. Test en Task 2.
- **Celular a 375px:** la cinta no puede crear scroll horizontal en la página. Test e2e en Task 3.
- **Reducir movimiento:** las 12 baldosas quedan visibles dentro del ancho de la sección, sin la copia. Test e2e en Task 3.
- **Teclado:** el botón de pausa detiene de verdad las dos cintas y anuncia su estado (`aria-pressed`). Tests en Task 3.

---

### Task 1: Logos de las tecnologías

**Files:**
- Create: `src/components/sections/TechIcon.tsx`
- Test: `src/components/sections/TechIcon.test.tsx`

**Interfaces:**
- Produces: `export function TechIcon({ name }: { name: string }): JSX.Element` — devuelve `<svg viewBox="0 0 24 24" aria-hidden="true" data-tech-icon="svg">` con un `<path fill="currentColor">`, o `<span aria-hidden="true" data-tech-icon="glyph">` con el texto del glifo. Produce también `export const TECH_ICONS: Record<string, { path: string } | { glyph: string }>`, con clave igual al `name` de `stack.json`.

- [ ] **Step 1: Escribir los tests que fallan**

```tsx
import stackEn from "../../../content/en/stack.json";
// test "every technology in stack.json has its own icon"
//   for each item of stackEn.flatMap(g => g.items): expect(TECH_ICONS[item.name]).toBeDefined()
// test "logos render as a single-colour svg"
//   render(<TechIcon name="PostgreSQL" />); svg = container.querySelector('[data-tech-icon="svg"]')
//   expect(svg).toHaveAttribute("aria-hidden", "true"); expect(svg.querySelector("path")).toHaveAttribute("fill", "currentColor")
// test "SQL and Testing use a typographic glyph"
//   render(<TechIcon name="SQL" />) → [data-tech-icon="glyph"] has text "SQL"
//   render(<TechIcon name="Testing" />) → [data-tech-icon="glyph"] has text "TEST"
// test "an unknown technology falls back to its first three letters"
//   render(<TechIcon name="Kubernetes" />) → [data-tech-icon="glyph"] has text "KUB"
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `pnpm vitest run src/components/sections/TechIcon.test.tsx`
Expected: FAIL, no se puede resolver `./TechIcon`.

- [ ] **Step 3: Implementar `TechIcon` y `TECH_ICONS`**

Trazados de Simple Icons (CC0), atributo `d` del SVG de cada slug: TypeScript `typescript`, JavaScript `javascript`, NestJS `nestjs`, React `react`, Next.js `nextdotjs`, PostgreSQL `postgresql`, TypeORM `typeorm`, Drizzle ORM `drizzle`, Git `git`, Docker `docker`. Glifos: SQL → `"SQL"`, Testing → `"TEST"`. Cabecera del archivo con una línea que cite Simple Icons y su licencia CC0. Obtener los trazados del paquete publicado `simple-icons` (por ejemplo `https://unpkg.com/simple-icons@<versión exacta>/icons/<slug>.svg`), sin añadirlo a `package.json`; si un slug no existe en esa versión, usar glifo y anotarlo en el informe.

- [ ] **Step 4: Ejecutar y ver que pasan**

Run: `pnpm vitest run src/components/sections/TechIcon.test.tsx`
Expected: PASS, 4 tests.

---

### Task 2: Cintas de baldosas

**Files:**
- Modify: `src/components/sections/Material.tsx` (reescritura)
- Modify: `src/components/sections/Material.module.css` (reescritura)
- Modify: `src/i18n/dictionaries/en.json`, `src/i18n/dictionaries/es.json` (bloque `material`)
- Test: `src/components/sections/Material.test.tsx`

**Interfaces:**
- Consumes: `TechIcon` de Task 1.
- Produces: el DOM que usa Task 3. La sección lleva `data-material-paused="false"`. Cada cinta es `<div className={s.tape} data-material-tape data-direction="left" | "right">` que contiene `<div className={s.track}>` con dos `<ul>`: el primero con `aria-label` igual al nombre de la categoría o categorías de esa cinta (por ejemplo "Lenguajes · Frameworks"); el segundo con `aria-hidden="true"` e `inert` y sin `data-material-item`. Cada baldosa: `<li className={s.tile} data-material-item>` con `TechIcon`, el nombre en `<span className={s.name}>`, la categoría en `<span className={s.category}>` y una lista de marcas `<span data-material-usage={u}><span className={mark} aria-hidden="true" />{t.usedIn[u]}</span>` en el orden `work`, `projects`, `studies`, solo para los usos presentes.
- Diccionario: se borran `material.technology`, `material.notUsed` y `material.usedInNote`; se añaden `material.pause` ("Pause" / "Pausar") y `material.play` ("Play" / "Reanudar"), que usa Task 3.

- [ ] **Step 1: Escribir los tests que fallan**

Render de `<Material groups={stackEn} dict={en} />` con `stackEn` de `content/en/stack.json` y `en` del diccionario:

```tsx
// test "two tapes, the first running left and the second right"
//   container.querySelectorAll("[data-material-tape]") length 2; data-direction "left" then "right"
// test "each technology is listed once for assistive tech"
//   container.querySelectorAll("[data-material-item]") length 12
//   screen.getAllByRole("listitem") length 12   // the duplicate is aria-hidden
//   every duplicate <ul> has aria-hidden="true" and the inert attribute
// test "a tile shows its name, category and where it was used"
//   first = container.querySelector("[data-material-item]")
//   expect(first).toHaveTextContent("TypeScript"); toHaveTextContent("Languages")
//   [...first.querySelectorAll("[data-material-usage]")].map(e => e.dataset.materialUsage) equals ["work", "projects"]
//   first.querySelector('[data-material-usage="work"]') has text "REAL-WORLD DEV"
// test "never says how long"
//   container.textContent not matching /\bYRS?\b|\d+\s*years?/i
// test "the long context is not shown"
//   container.textContent does not contain "NestJS APIs and React frontends"
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `pnpm vitest run src/components/sections/Material.test.tsx`
Expected: FAIL (hoy hay tablas, no `[data-material-tape]`).

- [ ] **Step 3: Reescribir `Material.tsx`**

Misma firma `Material({ groups, dict }: Props)`. Reparto de grupos igual al actual: `half = Math.ceil(groups.length / 2)`, primera cinta `groups.slice(0, half)`, segunda `groups.slice(half)`, sin cintas vacías. La primera va `left`, la segunda `right`. Comentario de cabecera nuevo que describa las cintas. Deja un hueco junto a `SectionHeader` para el botón de Task 3 (se añade allí).

- [ ] **Step 4: Reescribir `Material.module.css`**

Valores de partida (se ajustan a ojo en Task 3): baldosa de `calc(220 * var(--su))` de lado desde 1024px y `9.5rem` en celular, borde 2px `var(--line)`, logo de 40% del lado, nombre en `var(--font-text)` mayúsculas, categoría en `var(--font-mono)` 0.6875rem con `letter-spacing: 0.14em` y `var(--ink-label)`. `.tape { overflow: hidden }`; `.track { display: flex; width: max-content; animation: tape 40s linear infinite }` con `@keyframes tape { to { transform: translateX(-50%) } }`; `[data-direction="right"] .track { animation-direction: reverse }`; `.tape:hover .track` y `[data-material-paused="true"] .track` con `animation-play-state: paused`. Las dos `<ul>` con el mismo `gap` y un `padding-right` igual al gap, para que el -50% cierre el bucle sin salto. Dentro de `@media (prefers-reduced-motion: reduce)`: `.track { animation: none; width: auto }`, el `<ul>` con `aria-hidden` en `display: none`, y la primera `<ul>` con `flex-wrap: wrap`.

- [ ] **Step 5: Actualizar los diccionarios**

Borrar `technology`, `notUsed`, `usedInNote` del bloque `material` y añadir `pause` / `play` en los dos idiomas.

- [ ] **Step 6: Ejecutar unit tests, tipos y lint**

Run: `pnpm vitest run && pnpm typecheck && pnpm lint`
Expected: todo en verde, incluido `src/content/parity.test.ts`.

---

### Task 3: Pausa, e2e y ajuste visual

**Files:**
- Create: `src/components/sections/TapeToggle.tsx`
- Modify: `src/components/sections/Material.tsx` (montar el botón)
- Modify: `src/components/sections/Material.module.css` (estilo del botón y ajustes a ojo)
- Modify: `e2e/page.spec.ts` (reemplazar los dos tests de MATERIAL, hoy en las líneas 179–214)

**Interfaces:**
- Consumes: el DOM y las claves `material.pause` / `material.play` de Task 2.
- Produces: `export function TapeToggle({ pause, play }: { pause: string; play: string }): JSX.Element` — componente cliente (`"use client"`) que renderiza `<button type="button" aria-pressed={paused} data-tape-toggle>` con el texto `pause` o `play`, y al hacer clic pone `data-material-paused` en el `section#material` más cercano (`closest("section")`) a `"true"` o `"false"`. Estilo de botón mono y con borde duro, como el botón MENU de la barra.

- [ ] **Step 1: Escribir los e2e que fallan, en lugar de los dos tests de la matriz**

```ts
// test "material is two tapes of technologies, never how long" (1920x1080, /en)
//   [data-material-tape] count 2; [data-material-item] count 12
//   first item contains "TypeScript"; its [data-material-usage] count 2; work usage visible
//   second tape's .track (locator "[data-material-tape] >> nth=1" then first div child) has CSS animation-direction "reverse"
//   transform of the first track differs between two reads 500ms apart (it moves)
//   #material not containing /\bYRS?\b|\d+\s*years?/i
// test "hovering a tape pauses it" → hover first tape; its track has CSS animation-play-state "paused"
// test "the pause button stops both tapes" → click [data-tape-toggle]; aria-pressed "true"; text "Play";
//   both tracks animation-play-state "paused"; click again → aria-pressed "false"
// test "material fits a phone and reads in Spanish" (375x812, /es)
//   first item [data-material-usage="work"] has text "DESARROLLO REAL"
//   page.evaluate(() => document.documentElement.scrollWidth) <= 375
// test "with reduced motion the tiles sit still in a grid" (emulateMedia reducedMotion "reduce", 1440x900, /en)
//   tracks have animation-name "none"; every [data-material-item] boundingBox x >= section x
//   and x + width <= section x + width; the aria-hidden <ul> is not visible
```

- [ ] **Step 2: Ejecutar y ver que el de la pausa falla**

Run: `pnpm e2e e2e/page.spec.ts -g "material|tape|pause"`
Expected: FAIL en "the pause button stops both tapes" (no existe `[data-tape-toggle]`); el resto ya debería pasar con Task 2.

- [ ] **Step 3: Implementar `TapeToggle` y montarlo junto a `SectionHeader` en `Material.tsx`**

- [ ] **Step 4: Ejecutar e2e de la página y del cursor**

Run: `pnpm e2e e2e/page.spec.ts e2e/cursor.spec.ts`
Expected: PASS (el cursor "explore" sobre `#material` sigue igual).

- [ ] **Step 5: Revisar en el navegador y ajustar**

Abrir `/es` y `/en` con el servidor de desarrollo, a 1920, 1024 y 375 de ancho, en tema oscuro. Ajustar tamaño de baldosa, velocidad (que se pueda leer un nombre mientras pasa) y separación entre cintas. Captura de pantalla como prueba.

- [ ] **Step 6: Suite completa**

Run: `pnpm vitest run && pnpm typecheck && pnpm lint && pnpm e2e`
Expected: todo en verde (incluye las comprobaciones de axe que ya existan).

- [ ] **Step 7: Proponer el commit a bmunoz**

Listar los archivos de este plan (spec, plan, `TechIcon.*`, `TapeToggle.tsx`, `Material.*`, diccionarios, `e2e/page.spec.ts`) y preguntar si se commitean aparte de los cambios ajenos que ya había en el árbol. Mensaje propuesto: `feat(material): show the stack as two tapes of logo tiles`, sin trailer de coautoría.
