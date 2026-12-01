# Hero — bajada bajo la luz al hacer scroll Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** En escritorio (modo `full`), reemplazar la dispersión de letras del pin por la "bajada bajo la luz" del preview `docs/superpowers/specs/assets/hero-scroll.html#b2`.

**Architecture:** La línea de tiempo del pin (scrub de GSAP, que ya da el suavizado) anima un valor `dive` de 0 a 1 y publica cada cambio en un pequeño store por escenario. `LumosWand`, que ya es el único que escribe `--lumos-x/y/r` en la capa revelada, lee `dive` en su bucle: congela el origen de la luz en la posición de la varita, agranda el radio hasta cubrir el escenario, dibuja el anillo y desvanece la varita. La misma línea de tiempo mueve el código, el titular en alambre y atenúa la superficie con transforms y opacidad.

**Tech Stack:** Next.js 16, React 19, GSAP + ScrollTrigger, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-01-hero-lumos-design.md` (sección 6, "Scroll en escritorio: bajada bajo la luz"). Referencia visual y de tiempos: `docs/superpowers/specs/assets/hero-scroll.html`, variante `b2` (lee su rama `v==='b2'` en `frame()`).

## Global Constraints

- Solo modo `full` (escritorio, puntero fino, sin reduced motion). Móvil, táctil y reduced motion no cambian: sin pin y sin bajada; en esos modos la varita conserva su ocultado actual por `scrollY > 8`.
- Pin igual que hoy: `start: "top top"`, `end: "+=120%"`, `scrub: 0.6`, un solo pin; todo se revierte al subir.
- Curvas (con `smooth(a, b, x)` = smoothstep): apertura de la luz `smooth(0, .62, dive)`; radio final `far * 1.15`, donde `far` es la distancia del origen a la esquina más lejana del escenario; anillo con opacidad `(1 - smooth(.35, .66, dive)) * smooth(0, .04, dive)` y radio `R - feather / 2`, con `feather = min(140, R * .35)`; varita con opacidad `1 - smooth(0, .18, dive)`.
- Línea de tiempo, 1 unidad, `ease: "none"`: `dive` 0→1 en todo el tramo; código revelado `y` 0→`-38vh` en todo el tramo; titular en alambre `scale` 1→1.05 entre .2 y 1, `y` 0→`-36px` entre .55 y 1, opacidad 1→0 entre .72 y 1; superficie (titular real, barra, línea de estado, tagline y CTA) opacidad 1→0.1 entre .4 y .62.
- `[data-hero-foot]` nunca se anima y queda por encima de la capa revelada (sigue legible).
- Mientras `dive > 0.02`, el escenario lleva `data-wand-hidden` (vuelve la etiqueta del cursor del sitio).
- Nada se reconstruye por cuadro; sin dependencias nuevas.

## Review Focus

- Volver a subir a mitad de la bajada: la luz se cierra hacia el mismo origen y, en 0, la varita retoma el puntero (el origen deja de estar congelado).
- Cambiar de ruta con el hero arriba y luego bajar: un solo pin y la bajada funciona con el nuevo titular.
- Redimensionar la ventana a mitad de la bajada: `far` se recalcula y la luz sigue cubriendo todo.
- Pasar de escritorio a móvil (ancho < 768) con el pin activo: se revierte todo y la varita queda en su modo normal.
- Recargar la página ya bajada (scroll restaurado a mitad del pin): el estado coincide con la posición.

---

### Task 1: Bajada bajo la luz

**Files:**
- Create: `src/motion/hero/diveStore.ts`
- Modify: `src/motion/hero/heroTimeline.ts` (nuevo `buildHeroDive`; se quitan `buildHeroTimeline` y `scatterFor`, que dejan de usarse; `getHeroGlyphs` y `buildHeroEntrance` se quedan)
- Modify: `src/motion/hero/HeroKinetic.tsx` (usa `buildHeroDive` en modo `full`)
- Modify: `src/components/hero/XrayLayer.tsx` (atributos `data-xray-code` y `data-xray-head`)
- Modify: `src/motion/lumos/LumosWand.tsx`, `src/motion/lumos/lumosMath.ts` (`smooth`, `diveRadius`), `src/motion/lumos/Lumos.module.css` y/o `src/components/hero/Hero.module.css` (anillo; pie por encima de la capa)
- Test: `src/motion/hero/heroTimeline.test.ts`, `src/motion/lumos/lumosMath.test.ts`, `src/motion/lumos/LumosWand.test.tsx`, `e2e/hero.spec.ts`

**Interfaces:**
- Produces:
  - `diveStore.ts`: `setDive(stage: HTMLElement, value: number): void`, `getDive(stage: HTMLElement): number` (0 si nunca se fijó), `onDive(stage: HTMLElement, cb: (value: number) => void): () => void` (devuelve la función para desuscribirse). Guardado en un `WeakMap`.
  - `buildHeroDive(root: HTMLElement): gsap.core.Timeline` en `heroTimeline.ts`, con los tramos de las Global Constraints; anima un objeto proxy `{ dive }` cuyo `onUpdate` llama a `setDive(root, proxy.dive)`; al revertir deja `dive` en 0.
  - `lumosMath.ts`: `smooth(a: number, b: number, x: number): number` (smoothstep acotado) y `diveRadius(base: number, far: number, dive: number): number` = `base + (far * 1.15 - base) * smooth(0, .62, dive)`.

- [ ] **Step 1: Write the failing tests**
  - `lumosMath.test.ts`: `smooth(0, 1, -1) === 0`, `smooth(0, 1, 2) === 1`, `smooth(0, 1, .5) === .5`; `diveRadius(200, 1000, 0) === 200`; `diveRadius(200, 1000, 1) === 1150`.
  - `heroTimeline.test.ts` (fixture con escenario, `[data-xray-code]`, `[data-xray-head]`, superficie y `[data-hero-foot]`): con `tl.progress(0)` `getDive(root) === 0`; con `tl.progress(1)` `getDive(root) === 1`, la `y` del código es `-38vh` en px, la opacidad del titular en alambre es 0 y la de la superficie es 0.1; el pie no tiene transform ni opacidad en ningún punto; `ctx.revert()` deja `getDive(root) === 0` y los estilos limpios. Se quitan los tests de dispersión (`scatterFor` y los de rotación y escala del scrub).
  - `LumosWand.test.tsx` (escenario simulado de 1440×900, `useMotion` con `full: true`): tras `setDive(stage, 1)` y avanzar un cuadro, `--lumos-r` > `Math.hypot(1440, 900)`, la varita tiene opacidad 0 y el escenario lleva `data-wand-hidden`; el origen (`--lumos-x/y`) no sigue un `pointermove` mientras `dive > 0`; tras `setDive(stage, 0)` el escenario pierde `data-wand-hidden` y el origen vuelve a seguir el puntero. Con `full: false` y `scrollY` > 8, el ocultado actual sigue igual.
- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/motion`
Expected: FAIL.

- [ ] **Step 3: Implement** `diveStore`, `buildHeroDive`, los cambios de `HeroKinetic`, `XrayLayer`, `lumosMath` y `LumosWand` (origen congelado al pasar de 0 a más de 0; anillo como un `<circle>` más en el SVG de la varita, creado una vez; en modo `full` no se usa el ocultado por `scrollY`), y el CSS del anillo y del pie.
- [ ] **Step 4: Update e2e** en `e2e/hero.spec.ts`: el test que comprobaba que las letras se movían a mitad del pin pasa a comprobar que, a 0.6 pantallas de scroll, `--lumos-r` de la capa supera el ancho del viewport, la varita está a opacidad 0 y `[data-hero-foot]` sigue visible; al volver arriba, `--lumos-r` vuelve a ser menor de 300 px y la varita a opacidad 1. El test de un solo pin tras cambiar de ruta se mantiene. Ajusta cualquier otra aserción sobre la dispersión.
- [ ] **Step 5: Run everything**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build && pnpm e2e`
Expected: todo en verde.

- [ ] **Step 6: Check by eye** con `pnpm dev` en `http://localhost:3000/es` a 1440×900: bajar despacio y rápido con la rueda, subir a mitad, cambiar de ruta y volver a bajar. Debe verse como la variante `b2` del preview, sin tirones.

- [ ] **Step 7: Commit**

```bash
git add src e2e
git commit -m "feat(hero): descend under the light on scroll instead of scattering letters"
```
