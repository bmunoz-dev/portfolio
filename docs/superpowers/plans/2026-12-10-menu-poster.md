# Menú "Póster" — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir el panel del botón MENÚ en un póster: las cuatro secciones apiladas en Anybody condensada sobre la nube de puntos viva del hero, con notas en mono, tira vertical y pie de estado.

**Architecture:** `StarField` gana un encuadre `"menu"` (función pura `starFrame` en `stars.ts`) y se pausa cuando `<html>` tiene `data-menu-open`, atributo que pone `SiteMenu` mientras está abierto. `SiteMenu` monta la nube solo con el panel abierto (prop `whileOpen`). `Nav` (componente de servidor) arma la composición con datos de una función pura `menuFacts` que el layout alimenta con el contenido; `NavLinks` acepta una nota por sección.

**Tech Stack:** Next.js 16 (App Router), React 19, CSS Modules, Vitest + Testing Library (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-10-menu-poster-design.md` (maqueta: `design/brutalismo/menu-direcciones.html`, opción B).

## Global Constraints

- Se construye encima del trabajo sin commit del árbol. **No se hace ningún commit** durante la ejecución: los archivos tocados (`Nav.module.css`, `Nav.tsx`, diccionarios…) ya traen cambios del usuario sin commit, y commitearlos los arrastraría. Al final se le pregunta al usuario.
- El hero tiene que verse y moverse exactamente igual que hoy en el árbol: el encuadre `"hero"` de `StarField` conserva sus valores actuales.
- Paleta y tipos del sitio: `--bg`, `--ink`, `--ink-2`, `--line`, `--acc-2`, `--font-mono`, `--font-anybody`. Sin grano ni textura de papel.
- Se conservan `data-menu-button`, `data-menu-panel`, los enlaces dentro de un `nav`, `data-cursor="open"` en cada enlace, `[data-clock]`, `[data-status-dot]` y `[data-status-foot]` dentro del panel (los usan los e2e).
- Todo texto nuevo va en `src/i18n/dictionaries/{es,en}.json` con las mismas claves (lo exige `dictionaries.test.ts`) y sin cadenas vacías.
- Repo público: no se escribe nada de la empresa que no esté ya en los diccionarios o el contenido.
- Contraste AA en todas las notas: ningún texto sobre el núcleo brillante de la nube; la nube del menú va a `opacity: 0.55`.
- Movimiento reducido: sin barrido, sin entrada escalonada, sin ensanche animado; la nube queda en un cuadro quieto (ya lo hace `StarField` con `reduced`).
- Markdown del repo: cada párrafo en una sola línea.

## Review Focus

- Menú abierto encima del hero en un teléfono: la nube del hero debe quedar pausada y la del menú detrás de las palabras sin tapar el texto → e2e `@mobile` del Task 5 comprueba `data-menu-open` y que ninguna palabra desborde el ancho.
- Abrir y cerrar el menú varias veces: la nube del menú se desmonta y no deja `requestAnimationFrame` vivos, y la del hero vuelve a animarse → test de `SiteMenu` (Task 2) y e2e del Task 5 (atributo quitado al cerrar).
- Navegar con teclado por las palabras: el foco produce el mismo estado que el hover (otras en contorno) y el anillo de foco se ve → e2e del Task 5 con `keyboard.press("Tab")`.
- Contenido con un solo drop o sin changelog (fixtures distintos): las notas no muestran "1 drops" ni revientan → tests de `menuFacts` (Task 3).
- Cambiar de idioma con el menú abierto: las notas salen en el idioma nuevo → los e2e existentes de `LangSwitch` más la aserción de texto en inglés del Task 5.

---

### Task 1: Encuadre del menú y pausa en `StarField`

**Files:**
- Modify: `src/motion/stars/stars.ts`
- Modify: `src/motion/stars/StarField.tsx`
- Create: `src/motion/stars/stars.test.ts`

**Interfaces:**
- Produces: `export type StarFrameKind = "hero" | "menu"`; `export function starFrame(kind: StarFrameKind, cw: number, ch: number, small: boolean): { f: number; ox: number; oy: number }`; `export const MENU_OPEN_ATTR = "data-menu-open"`; `StarField` acepta `frame?: StarFrameKind` (por defecto `"hero"`).

- [ ] **Step 1: Write the failing test** en `src/motion/stars/stars.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { starFrame } from "./stars";

describe("starFrame", () => {
  it("keeps the hero framing on desktop", () => {
    expect(starFrame("hero", 1600, 900, false)).toEqual({ f: 900 * 1.15, ox: 800, oy: 900 * 0.42 });
  });
  it("keeps the hero framing on phones", () => {
    expect(starFrame("hero", 400, 800, true)).toEqual({ f: 400 * 0.72, ox: 200, oy: 800 * 0.36 });
  });
  it("centres a tighter, larger cloud in the menu box", () => {
    expect(starFrame("menu", 600, 700, false)).toEqual({ f: 600 * 1.5, ox: 300, oy: 350 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/motion/stars/stars.test.ts`
Expected: FAIL, `starFrame` is not exported.

- [ ] **Step 3: Implement `starFrame` and `MENU_OPEN_ATTR` in `stars.ts`, and use them in `StarField.tsx`**

`starFrame` devuelve para `"hero"` los mismos valores que hoy están en línea en `render()` (`f = min(cw,ch) * (small ? 0.72 : 1.15)`, `ox = cw*0.5`, `oy = ch * (small ? 0.36 : 0.42)`), y para `"menu"` `f = min(cw,ch) * 1.5`, `ox = cw*0.5`, `oy = ch*0.5` (el 1.5 se afina en el Task 6 para que el brillo ocupe ~40 % del recuadro; si cambia, se actualiza el test). En `StarField`: prop `frame = "hero"`, `render()` toma `f/ox/oy` de `starFrame(frame, CW, CH, innerWidth < 768)`, y el bucle no avanza el reloj ni dibuja cuando `frame === "hero" && document.documentElement.hasAttribute(MENU_OPEN_ATTR)` (mismo trato que `!onScreen`: `last = now`). Agregar `frame` a las dependencias del efecto. Actualizar el comentario del componente.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/motion/stars src/components/hero`
Expected: PASS (incluido `Hero.test.tsx` sin cambios).

---

### Task 2: `SiteMenu` marca `<html>` y monta la nube solo abierto

**Files:**
- Modify: `src/components/layout/SiteMenu.tsx`
- Modify: `src/components/layout/SiteMenu.test.tsx`

**Interfaces:**
- Consumes: `MENU_OPEN_ATTR` de `@/motion/stars/stars` (Task 1).
- Produces: prop nueva `whileOpen?: React.ReactNode`, renderizada dentro del panel (antes de `children`) solo cuando `open` es `true`.

- [ ] **Step 1: Write the failing tests** en `SiteMenu.test.tsx` (el helper `menu()` pasa `whileOpen={<canvas data-testid="art" />}`):

```ts
it("marks <html> with data-menu-open only while open", () => {
  menu();
  expect(document.documentElement).not.toHaveAttribute("data-menu-open");
  fireEvent.click(screen.getByRole("button", { name: /Menú/ }));
  expect(document.documentElement).toHaveAttribute("data-menu-open");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(document.documentElement).not.toHaveAttribute("data-menu-open");
});

it("mounts whileOpen only while the panel is open", () => {
  menu();
  expect(screen.queryByTestId("art")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Menú/ }));
  expect(screen.getByTestId("art")).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByTestId("art")).toBeNull();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/layout/SiteMenu.test.tsx`
Expected: FAIL en los dos tests nuevos.

- [ ] **Step 3: Implement** — en el efecto de apertura, `document.documentElement.setAttribute(MENU_OPEN_ATTR, "")` y quitarlo en el cleanup; renderizar `{open && whileOpen}` dentro del `div` del panel.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/layout/SiteMenu.test.tsx`
Expected: PASS (6 tests).

---

### Task 3: Datos y textos del póster

**Files:**
- Create: `src/lib/menu-facts.ts`
- Create: `src/lib/menu-facts.test.ts`
- Modify: `src/i18n/dictionaries/es.json`, `src/i18n/dictionaries/en.json`
- Modify: `src/app/[lang]/layout.tsx`
- Modify: `src/components/layout/Nav.tsx` (solo la firma: `facts: MenuFacts`)

**Interfaces:**
- Consumes: `DropMeta`, `ChangelogEntry`, `Profile` de `@/content/schemas`; `getDrops`, `getChangelog`, `getProfile` de `@/content/read`.
- Produces:
  - `export type MenuFacts = { drops: string; dropTitles: string[]; latest: string | null; email: string; displayName: string; collection: string }`
  - `export function menuFacts(input: { drops: DropMeta[]; changelog: ChangelogEntry[]; profile: Profile; dropForms: { one: string; other: string }; lang: Locale }): MenuFacts`
  - `Nav` props: `{ lang: Locale; dict: Dictionary; facts: MenuFacts }`.
  - Claves nuevas bajo `nav.poster` (abajo).

Claves (es / en):

```json
"poster": {
  "drops": { "one": "1 drop", "other": "{n} drops" },
  "aboutNote": "quién está detrás de la API",
  "dataFirst": "Empiezo por los datos",
  "unseen": "Lo que nadie ve y todos usan",
  "place": "Medellín · CO"
}
```

```json
"poster": {
  "drops": { "one": "1 drop", "other": "{n} drops" },
  "aboutNote": "who is behind the API",
  "dataFirst": "I start with the data",
  "unseen": "What nobody sees and everyone uses",
  "place": "Medellín · CO"
}
```

- [ ] **Step 1: Write the failing tests** en `src/lib/menu-facts.test.ts`, con fixtures mínimos tipados (perfil con `displayName: "B. Muñoz"`, `email: "a@b.co"`, `spec.collection: "EDICIÓN 2026"`):
  - `"counts the drops in the page's language"`: 3 drops → `drops === "3 drops"`, `dropTitles` en el orden recibido.
  - `"uses the singular for one drop"`: 1 drop → `drops === "1 drop"`.
  - `"takes the first changelog entry as the latest"`: `[{version:"v1.0", period:"Jul 2026–hoy", …}, {version:"v0.9", …}]` → `latest === "v1.0 · Jul 2026–hoy"`.
  - `"has no latest without a changelog"`: `[]` → `latest === null`.
  - `"passes email, display name and collection through"`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/menu-facts.test.ts`
Expected: FAIL, módulo no encontrado.

- [ ] **Step 3: Implement `menuFacts`** con `Intl.PluralRules(lang)` para elegir `one`/`other` y `{n}` reemplazado (mismo patrón que `count` en `Experience.tsx`). Agregar las claves a los dos diccionarios. En `layout.tsx`, pasar `facts={menuFacts({ drops: getDrops(lang), changelog: getChangelog(lang), profile: getProfile(lang), dropForms: dict.nav.poster.drops, lang })}` a `<Nav>`, y agregar `facts` a las props de `Nav` (todavía sin usarlo en el marcado).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/menu-facts.test.ts src/i18n && npm run typecheck`
Expected: PASS y sin errores de tipos.

---

### Task 4: Una nota por sección en `NavLinks`

**Files:**
- Modify: `src/components/layout/NavLinks.tsx`
- Modify: `src/components/layout/NavLinks.test.tsx`

**Interfaces:**
- Produces: `NavLinks` acepta `notes?: Partial<Record<"work" | "changelog" | "about" | "contact", React.ReactNode>>`. Cada nota se renderiza como hermana del enlace dentro de su `li`: `<span className={s.note}><b>{NN}</b>{nota}</span>`, con `NN` = `01`…`04` según el orden. Sin `notes`, el marcado queda como hoy.

- [ ] **Step 1: Write the failing test** `"renders each note beside its link, numbered, outside the link"`: con `notes={{ work: "3 drops", contact: "a@b.co" }}`, el `li` de Work contiene el texto `01` y `3 drops`, el enlace Work tiene nombre accesible exacto `"Work"`, y el `li` de About no tiene `span` de nota.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/layout/NavLinks.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement** la prop `notes`. Cada `li` lleva además `style={{ "--i": index }}` para la entrada escalonada del Task 5.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/layout/NavLinks.test.tsx`
Expected: PASS.

---

### Task 5: La composición del póster (`Nav` + estilos) y sus e2e

**Files:**
- Modify: `src/components/layout/Nav.tsx`
- Modify: `src/components/layout/Nav.module.css`
- Modify: `e2e/layout.spec.ts` (tests nuevos; los existentes no deberían cambiar)

**Interfaces:**
- Consumes: `facts: MenuFacts` (Task 3), `whileOpen` (Task 2), `notes` (Task 4), `StarField` con `frame="menu"` (Task 1).

Marcado de `Nav` dentro de `SiteMenu` (en este orden de lectura, que es también el orden de tabulación):

- `whileOpen={<StarField frame="menu" className={s.cloud} />}`.
- `<nav className={s.menuNav}>` con `<NavLinks lang labels notes={{ work: <>{facts.drops}<br />{facts.dropTitles.join(" · ")}</>, changelog: facts.latest, about: dict.nav.poster.aboutNote, contact: facts.email }} />` (`changelog` se omite si `latest` es `null`).
- Bloques sueltos, como texto real (`<p className={s.block}>`, sin `aria-hidden`): nombre (`facts.displayName`) + `dict.nav.meta.currentlyValue`; `dict.nav.poster.dataFirst`; `dict.nav.poster.unseen`.
- Tira vertical `<p className={s.strip}>`: `dict.nav.poster.place`, `06°15′N 75°34′W` (constante en el componente), `facts.collection`.
- Pie `<div className={s.foot}>`: `facts.displayName`; `<StatusDot /> <StatusFoot labels={dict.statusFoot} /> · <MedellinClock />`; `MMXXVI` (constante junto a las coordenadas, comentada como el año de `collection`).
- `<div className={s.panelLang}>{langSwitch}</div>` como hoy (solo teléfonos).

CSS (desktop ≥768 px), valores de partida tomados de la maqueta B:

- `.panel`: rejilla de una capa (`position: relative` para hijos absolutos), mismo barrido `panelIn`.
- `.cloud`: `position: absolute; right: 7vw; top: 10vh; width: 42vw; height: 80vh; opacity: 0.55; mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 0 30%, rgb(0 0 0 / 0.5) 55%, transparent 72%); pointer-events: none`.
- `.links`: Anybody 900, `wdth` 58, `line-height: 0.79`, `font-size: min(12.4vw, 21vh)`; enlace actual en `--acc-2`.
- Estado activo: `.links:has(a:hover, a:focus-visible) a:not(:hover, :focus-visible) { color: transparent; -webkit-text-stroke: 1.5px var(--line) }`; el enlace activo pasa a `wdth` 72 con `transition: font-variation-settings 0.35s cubic-bezier(0.2, 0.7, 0, 1)` y su `.note` a `--acc-2`.
- `.note`: `position: absolute` a la derecha de la palabra (`left: calc(100% + 1.2vw); top: 1.2vw`), mono `0.74vw` mínimo 11px, mayúsculas, `--ink-2`, número en `--ink`.
- `.block`: mono pequeño en mayúsculas con raya corta debajo (`::after`, 1.6vw × 1px), colocados sobre el borde tenue de la nube, nunca en su centro.
- `.strip`: `writing-mode: vertical-rl` en el borde derecho, mono espaciado `letter-spacing: 0.25em`, filetes `--line` entre piezas.
- `.foot`: filete `--line` arriba, tres piezas con `justify-content: space-between`.
- Entrada: `li` con `animation: wordIn 0.5s cubic-bezier(0.2, 0.7, 0, 1) both; animation-delay: calc(0.35s + var(--i) * 0.06s)` (sube 0.4em desde opacidad 0); `.note`, `.block`, `.strip` aparecen con `fadeIn` a 0.6 s. Todo dentro de 0.8 s.

Teléfonos (<768 px): palabras a todo el ancho con el `wdth` de hoy (`--links-wdth: 88`, `font-size: 12.5vw`); `.note` vuelve a flujo normal en una línea debajo de su palabra; `.cloud` `inset: 15vh 0 auto; width: 100%; height: 60vh; opacity: 0.35; z-index` detrás de las palabras; `.block` y `.strip` con `display: none`; `.foot` apilado.

`prefers-reduced-motion: reduce`: sin `panelIn`, sin `wordIn`/`fadeIn`, sin transición de `wdth`.

- [ ] **Step 1: Write the failing e2e tests** en `e2e/layout.spec.ts`, en la sección Menu:
  - `"the menu poster shows a note per section and the live cloud"`: en `/es`, `openMenu`; `menuPanel.locator("canvas[data-stars]")` visible; el panel contiene `"4 drops"` (los fixtures traen cuatro drops, publicados o no) y `"hola@example.com"`; `html` tiene `data-menu-open`; tras `Escape`, `html` no lo tiene y el canvas del panel no existe.
  - `"keyboard focus on a menu word outlines the others"`: `openMenu`, `Tab` hasta el segundo enlace; el primer enlace tiene `color` computado `rgba(0, 0, 0, 0)`; el enfocado no.
  - `"the menu poster speaks English on /en"`: en `/en`, el panel contiene `"who is behind the API"`.
  - `"the menu words fit the screen on phones @mobile"`: `openMenu`; para cada enlace, `boundingBox().x + width <= viewport.width`; `.strip` (ubicar por texto `06°15′N`) no visible.

- [ ] **Step 2: Run them to verify they fail**

Run: `npm run build:fixtures && npx playwright test e2e/layout.spec.ts`
Expected: los cuatro nuevos FAIL; los existentes PASS.

- [ ] **Step 3: Implement** el marcado de `Nav` y el CSS de arriba. Borrar de `Nav.module.css` las reglas que queden sin uso (`.meta`, `.cell`, `.label`, `.statusRow` si ya no se usan).

- [ ] **Step 4: Run the full checks**

Run: `npm run typecheck && npm run lint && npm test && npm run build:fixtures && npm run e2e`
Expected: todo PASS, incluidos `hero.spec.ts` (reloj en el panel) y `page.spec.ts` (estado "VERIFICANDO SISTEMAS…" en el panel).

---

### Task 6: Afinado en el navegador y la etiqueta del cursor

**Files:**
- Modify (si hace falta): `src/motion/stars/stars.ts` (factor del menú) y su test, `src/components/layout/Nav.module.css`, `src/motion/cursor/*`

- [ ] **Step 1: Reproduce the cursor label** — con el dev server (preview `portfolio-dev` de `.claude/launch.json`), abrir el menú en `/en` a 1920×918 y pasar el cursor por CONTACT. Lo esperado es la etiqueta "OPEN" completa. Si se ve recortada ("EN"), seguir superpowers:systematic-debugging, escribir primero un test que falle en `src/motion/cursor/Cursor.test.tsx` o `resolveCursorLabel.test.ts`, y corregir. Si no se reproduce, anotarlo en el informe final.

- [ ] **Step 2: Tune the composition** a 1920×1080, 1440×900 y 375×812: el brillo de la nube ocupa ~40 % del recuadro (ajustar el `1.5` de `starFrame("menu")` y su test), ninguna nota o bloque cae sobre el núcleo brillante, EXPERIENCIA puede cruzar el borde izquierdo de la nube, las cuatro palabras caben en alto entre la barra y el pie. Comprobar movimiento reducido con `emulateMedia({ reducedMotion: "reduce" })`.

- [ ] **Step 3: Verify the hero is unchanged** — capturas del hero antes y después a 1920×1080: misma nube, mismo encuadre; con el menú abierto y cerrado, la nube del hero reanuda.

- [ ] **Step 4: Run the full checks again**

Run: `npm run typecheck && npm run lint && npm test && npm run build:fixtures && npm run e2e`
Expected: todo PASS. Informar al usuario con capturas y preguntar si quiere commit.
