# DROPS con la piel "Carta" — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que cada tarjeta de DROPS muestre el nombre partido en filas de Anybody 900, cada una estirada a lo ancho para llenar la caja, con menos texto, contorno en la tarjeta tapada y relleno cobalto al pasar el mouse, sin cambiar la pila fijada ni el contador.

**Architecture:** Una función pura parte el título en filas (`titleRows`) y otra calcula el ancho de cada fila (`fitWdth`, búsqueda binaria sobre el eje `wdth`). Un componente cliente pequeño, `DropTitle`, mide en el navegador y escribe variables CSS (`--fs` en el título, `--wd` en cada fila). `buildDropsTimeline` anima una variable `--open` (0→1) en cada tarjeta mientras sube y marca `data-covered` en las tapadas; el CSS combina las dos: `wdth = 50 + (--wd − 50) · --open`.

**Tech Stack:** Next.js 16 (App Router), React 19, CSS Modules, GSAP 3 (ScrollTrigger), zod 4, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-drops-carta-design.md` · Maqueta: `design/brutalismo/drops-direcciones.html`, variante A2.

## Global Constraints

- No cambian el pin, las barras, el contador, `activeCard`/`barProgress`, el atajo del enlace `#work` ni el foco por teclado de `DropsStack`.
- Tarjeta: etiqueta del tipo en mono con fondo `var(--acc)` y texto `#fff`; "DROP 0N" en mono `var(--ink-2)`; nombre; cifra (`metric`) si la hay; "Ver drop →" con `dict.cursor.viewDrop`. Sin resumen, sin stack, sin enlaces.
- Las filas comparten un tamaño; cada fila tiene su propio `wdth`, de 50 a 150. Las filas empiezan en `wdth` 50 al entrar y terminan en su ancho ajustado.
- Tarjeta tapada (`data-covered`): las filas sin relleno, con trazo `var(--line)`. Sin hover.
- Hover o `:focus-visible` en la tarjeta de arriba (publicada): fondo y borde `var(--acc)`, texto `#fff`, etiqueta con fondo `var(--bg)`; el anillo de foco pasa a `var(--ink)` sobre el cobalto.
- Las tres líneas de cobalto del hero detrás de la sección: 1px, `var(--acc)`, opacidad 0.55, en `var(--gutter)`, 50 % y `100% − var(--gutter)`. Solo desde 768px.
- Número grande del contador: Anybody 900, `wdth` 58, con el mismo contorno y brillo de hoy.
- El título `01 DROPS` sigue con `SectionHeader` (Anton).
- Sin pila (táctil, angosto, movimiento reducido): no hay `--open`, así que las filas se ven con su ancho final; la caja de cada tarjeta mide al menos `11rem` de alto.
- Se conservan `id="work"`, `data-drops`, `data-drop`, `data-status`, `data-cursor` (en el enlace o en la tarjeta próximamente), `data-drops-current`, `data-drops-kind`, `data-drops-counter`, `data-progress`, `data-progress-fill`.
- El nombre accesible del `h3` es el título completo, una vez (`.visually-hidden` de `globals.css` + filas `aria-hidden`).
- Toda clave del diccionario que se toque se cambia en `en.json` y `es.json` a la vez.
- No se hacen commits sin que bmunoz lo pida; cuando lo pida, sin línea `Co-Authored-By`.

## Review Focus

- **La fuente llega tarde o cambia el tamaño de la ventana:** el nombre se vuelve a medir y sigue llenando la caja sin salirse. `DropTitle` mide tras `document.fonts.ready` y con un `ResizeObserver`; e2e en Task 4 a dos anchos.
- **Un título de una sola palabra sin `rows`** (por ejemplo "Drop 01" de los fixtures, o un drop nuevo): queda en una o dos filas según los espacios y no se sale de la caja aunque el alto mande. Test unitario en Task 2 y e2e `@fixtures` en Task 4.
- **Movimiento reducido o celular:** las filas aparecen con su ancho final (no a `wdth` 50) y sin pila. e2e en Task 4.
- **Lector de pantalla:** oye "andERP" o "Portafolio + API" una vez, no "AND ERP" ni el título dos veces. Test en Task 3.
- **Teclado sobre la tarjeta en cobalto:** el anillo de foco se sigue viendo. Revisión en el navegador en Task 4.

---

### Task 1: Campo `rows` y `titleRows`

**Files:**
- Modify: `src/content/schemas.ts:50-61` (`dropMetaSchema`)
- Create: `src/components/sections/titleRows.ts`
- Test: `src/components/sections/titleRows.test.ts`
- Modify: `content/drops/es/anderp.mdx`, `content/drops/en/anderp.mdx` (frontmatter)

**Interfaces:**
- Produces: `DropMeta.rows?: string[]`; `titleRows(title: string, rows?: string[]): string[]`.

- [ ] **Step 1: Write the failing tests** en `titleRows.test.ts`:
  - `titleRows("Nexus Soft")` → `["Nexus", "Soft"]`
  - `titleRows("Portafolio + API")` → `["Portafolio", "+ API"]` (una palabra sin letras ni dígitos se une a la siguiente; si es la última, a la anterior)
  - `titleRows("andERP")` → `["andERP"]`
  - `titleRows("andERP", ["and", "ERP"])` → `["and", "ERP"]`
  - `titleRows("  Drop   01 ")` → `["Drop", "01"]`
  - `dropMetaSchema.safeParse({...base, title: "andERP", rows: ["and", "ERP"]}).success` → `true`; con `rows: ["and", "ERPX"]` → `false` (las filas, sin espacios y en minúsculas, deben formar el título sin espacios y en minúsculas); con `rows: []` → `false`.
- [ ] **Step 2: Run** `pnpm test src/components/sections/titleRows.test.ts` — Expected: FAIL (módulo inexistente).
- [ ] **Step 3: Implement** `titleRows` y agregar a `dropMetaSchema` `rows: z.array(z.string().min(1)).min(1).optional()` con un `.refine` sobre el objeto (mensaje: `"rows must spell the title"`).
- [ ] **Step 4: Add** `rows: [and, ERP]` al frontmatter de los dos `anderp.mdx`.
- [ ] **Step 5: Run** `pnpm test` — Expected: PASS (incluye las pruebas de lectura de contenido).

### Task 2: `fitWdth` y `fitSize`

**Files:**
- Create: `src/motion/drops/fitRows.ts`
- Test: `src/motion/drops/fitRows.test.ts`

**Interfaces:**
- Produces:
  - `fitWdth(widthAt: (wdth: number) => number, avail: number): number`: el mayor `wdth` en [50, 150] con `widthAt(wdth) ≤ avail · 0.985`, por búsqueda binaria de 14 pasos, redondeado a 0.1. Si ni 50 cabe, devuelve 50.
  - `fitSize(box: { width: number; height: number }, widestAt50: number, rows: number): number`: tamaño en px = `min(box.height / rows / 0.82, 100 · box.width / widestAt50)`, donde `widestAt50` es el ancho de la fila más larga a `wdth` 50 y 100px.

- [ ] **Step 1: Write the failing tests:**
  - con `widthAt = (w) => 4 * w` y `avail = 400`: `fitWdth` está entre 98 y 98.6
  - con `avail` muy grande: `fitWdth` → `150`; con `avail = 10`: → `50`
  - `fitSize({ width: 800, height: 300 }, 400, 2)` → `300 / 2 / 0.82` (el alto manda)
  - `fitSize({ width: 300, height: 300 }, 600, 1)` → `50` (el ancho manda: una palabra larga sola no se sale)
- [ ] **Step 2: Run** `pnpm test src/motion/drops/fitRows.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** las dos funciones.
- [ ] **Step 4: Run** el mismo comando — Expected: PASS.

### Task 3: La tarjeta Carta

**Files:**
- Create: `src/components/sections/DropTitle.tsx` (`"use client"`)
- Modify: `src/components/sections/DropCard.tsx`, `src/components/sections/Drops.tsx`, `src/components/sections/Drops.module.css`, `src/motion/drops/DropsStack.module.css`, `src/app/[lang]/page.tsx:20`
- Test: `src/components/sections/DropCard.test.tsx`
- Modify: `e2e/page.spec.ts:16-18`

**Interfaces:**
- Consumes: `titleRows` (Task 1), `fitWdth`, `fitSize` (Task 2).
- Produces: `<DropTitle title: string rows: string[] className?: string />` renderiza `<h3>` con `<span class="visually-hidden">{title}</span>` y un `<span aria-hidden data-rows>` con un `<span data-row>` por fila. Escribe `--fs` (px) en el `h3` y `--wd` en cada fila, y pone `data-fit` en el `h3` cuando terminó de medir. `Drops` recibe `viewLabel: string` (`dict.cursor.viewDrop`) y lo pasa a cada `DropCard`.

- [ ] **Step 1: Write the failing tests** en `DropCard.test.tsx` (Testing Library, jsdom):
  - una tarjeta publicada de `{ title: "andERP", rows: ["and","ERP"], kind: "side-project" }`: `getByRole("heading", { level: 3, name: "andERP" })` existe; hay 2 `[data-row]` con texto `and` y `ERP`
  - contiene "SIDE PROJECT", "DROP 02" y "VER DROP"; no contiene el `summary`
  - con `metric` muestra su valor y su etiqueta; sin `metric`, no hay elemento `[data-metric]`
  - una tarjeta `coming-soon`: no hay `a`, ni "VER DROP"; `data-cursor="comingSoon"` sigue en el `article`
- [ ] **Step 2: Run** `pnpm test src/components/sections/DropCard.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement `DropTitle`.** Efecto de cliente: espera `document.fonts.ready` (con `catch`), mide cada fila con `width: max-content` a 100px y `wdth` 50 para `fitSize`, aplica `--fs`, y luego busca el `wdth` de cada fila con `fitWdth` (midiendo con `--open` forzado a 1). Repite en un `ResizeObserver` sobre `[data-rows]` (agrupado en un `requestAnimationFrame`). Antes de medir, CSS usa `--fs` por defecto `clamp(2.5rem, 9vw, 7rem)` y `wdth` 100 con `overflow: hidden` en la caja.
- [ ] **Step 4: Rewrite `DropCard`:** fila de arriba con la etiqueta (`dropLabel`) y "DROP 0N"; `DropTitle` con `titleRows(drop.title, drop.rows)`; pie con la cifra (`data-metric`) y `viewLabel →` (solo publicadas). Pasar `viewLabel` desde `page.tsx` → `Drops` → `DropCard`.
- [ ] **Step 5: Restyle** `Drops.module.css` según la maqueta A2 y las Global Constraints: fila con `font-variation-settings: "wdth" calc(50 + (var(--wd, 100) - 50) * var(--open, 1))`, `line-height: 0.8`, `white-space: nowrap`; `[data-covered]` en contorno; hover/`:focus-visible` cobalto en `.link` solo si la tarjeta no tiene `data-covered`; sombra dura `5px 5px 0 var(--acc-line)` solo en la primera (como hoy); las tres líneas del hero como `::before`/spans `aria-hidden` en la sección; `min-height: 11rem` de la caja fuera de la pila. En `DropsStack.module.css`, `.current` y `.total` pasan a `var(--font-anybody)` 900 `wdth` 58.
- [ ] **Step 6: Update** `e2e/page.spec.ts:16-18` para esperar `"DROP 0N"` y el tipo por separado (dos `toContainText`).
- [ ] **Step 7: Run** `pnpm test && pnpm typecheck && pnpm lint` — Expected: PASS.

### Task 4: Apertura y contorno en la línea de tiempo

**Files:**
- Modify: `src/motion/drops/dropsTimeline.ts`, `src/motion/drops/DropsStack.tsx` (limpieza)
- Test: `src/motion/drops/dropsTimeline.test.ts`, `e2e/drops.spec.ts`

**Interfaces:**
- Consumes: el CSS de Task 3, que lee `--open` (0–1) en `[data-drop]` y `[data-covered]`.
- Produces: `buildDropsTimeline` escribe `--open` y `data-covered`; la firma no cambia.

- [ ] **Step 1: Write the failing unit tests** en `dropsTimeline.test.ts`:
  - al inicio: `--open` de la tarjeta 0 es `"1"`, el de 1 y 2 es `"0"`; ninguna tiene `data-covered`
  - en `tl.time(1.5)`: `--open` de la tarjeta 1 ≈ 1; la tarjeta 0 tiene `data-covered`, la 1 no
  - en `tl.progress(1)`: las tarjetas 0 y 1 tienen `data-covered`, la 2 no; al volver a `progress(0)` ninguna
  - la apertura va retrasada respecto a la subida: en `tl.time(1 + 0.45 / 2)` el `--open` de la tarjeta 1 está entre 0 y 1
  - tras `ctx.revert()`, ninguna tarjeta tiene `--open` ni `data-covered`
- [ ] **Step 2: Run** `pnpm test src/motion/drops/dropsTimeline.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement:** en el mismo tramo `i` en que sube la tarjeta `i`, un `fromTo` de `"--open"` de 0 a 1 con `duration: SLIDE` y `ease: "power2.inOut"`. La tarjeta 0 empieza en 1. `data-covered` se pone en `onUpdate`: la tarjeta `j` está tapada si `j < activeCard(t, n)`. La limpieza tras el `revert` (quitar `data-covered` y `--open`) va en una función que el contexto de GSAP ejecuta, o en el cleanup de `DropsStack` si el test usa el mismo `revert`.
- [ ] **Step 4: Run** `pnpm test` — Expected: PASS.
- [ ] **Step 5: Write e2e tests** en `e2e/drops.spec.ts`:
  - escritorio 1440×900, tras el scroll al segundo drop: la primera tarjeta tiene `data-covered`; la segunda no
  - para cada tarjeta visible arriba: el ancho de cada `[data-row]` está entre el 95 % y el 100 % del ancho de `[data-rows]` (`boundingBox`), y ninguna fila se sale de su `article`
  - lo mismo a 1024×768 después de cambiar el tamaño de la ventana
  - con `reducedMotion: "reduce"` y con viewport 375×812: no hay `.pin-spacer`, y cada fila llena entre el 95 % y el 100 % de su caja
  - `@fixtures`: las tarjetas "Drop 01…03" (próximamente) y "Fixture Drop" cumplen la misma regla de ancho sin salirse
- [ ] **Step 6: Run** `pnpm e2e e2e/drops.spec.ts e2e/page.spec.ts` (y `@fixtures` como lo corre `playwright.config.ts`) — Expected: PASS.
- [ ] **Step 7: Check in the browser** (`http://localhost:3000/es`): comparar con la maqueta A2 en escritorio y a 375px; tabular hasta una tarjeta y confirmar que el anillo de foco se ve sobre el cobalto; ajustar tamaños finos a ojo.
