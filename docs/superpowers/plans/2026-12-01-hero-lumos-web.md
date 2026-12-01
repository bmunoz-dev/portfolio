# Hero Lumos — frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar el hero actual (BACK/END. y la etiqueta SPEC) por el hero "Lumos": una barra de rutas que pide datos reales a `portfolio-api`, un titular que cambia con la ruta y una varita cuya luz revela el código real que produce cada respuesta.

**Architecture:** El servidor renderiza el hero con `/whoami` desde el contenido local, así el titular (LCP) nunca espera a la red. Un componente cliente (`HeroStage`) tiene el estado de la ruta (`useProfileRoute`), hace la petición real y decide el texto de la línea de estado con una función pura (`toHeroStatus`). La capa revelada es una copia `aria-hidden` del titular más el código y el JSON; la varita (`LumosWand`) le pone una máscara radial con variables CSS. El pin cinético actual se generaliza a cualquier titular.

**Tech Stack:** Next.js 16 (App Router), React 19, GSAP + ScrollTrigger, zod (contenido) y zod/mini (API), Vitest + Testing Library, Playwright, Lighthouse CI.

**Spec:** `docs/superpowers/specs/2026-12-01-hero-lumos-design.md`. Referencia visual: `docs/superpowers/specs/assets/hero-proposals.html` (variante D, revelador Lumos). Su código es de maqueta: el comportamiento se copia, el código no.

**Depende de:** el plan `docs/superpowers/plans/2026-12-01-hero-lumos-api.md` ya ejecutado en `../portfolio-api`. La Task 1 copia código real de ese módulo. El frontend funciona sin el endpoint desplegado: usa el respaldo y lo dice.

**Antes de escribir código:** lee la guía relevante en `node_modules/next/dist/docs/` (lo pide `AGENTS.md`).

## Global Constraints

- Lighthouse móvil: rendimiento ≥ 85, accesibilidad ≥ 95, LCP < 2.5 s (`lighthouserc.json`). El LCP es el titular renderizado en el servidor.
- Sin dependencias nuevas.
- Nunca se muestra un código HTTP ni una latencia que no vengan de una petición real.
- El `h1` tiene un nombre accesible estable: `${fullName} — ${dict.hero.role}` (ES "Bayrol Muñoz — desarrollador backend", EN "Bayrol Muñoz — backend developer"), igual en todas las rutas.
- `fullName` ("Bayrol Muñoz") se usa solo en el hero. El resto del sitio sigue con `displayName`.
- Sin nombres de la franquicia ni citas: el guiño es la varita y las palabras "lumos" / "lumos maxima".
- La capa revelada y la varita son `aria-hidden` y no reciben foco ni clics.
- Todo texto nuevo va en `src/i18n/dictionaries/{es,en}.json`, con las mismas claves en los dos.
- Tiempos: estado "despertando" a los 2500 ms sin respuesta; se abandona a los 8000 ms. Lumos maxima dura 1400 ms.
- La varita escala con `clamp(width / 960, 1.2, 1.85)`.
- El SVG de la varita se actualiza por atributos y transformaciones: nunca se reconstruye el DOM en cada cuadro. El bucle se detiene cuando el hero sale de pantalla o la pestaña se oculta.
- Rutas: `whoami | stack | availability | drops`; URL `${apiUrl()}/profile/${section}?lang=${lang}`.

## Review Focus

- Elegir rutas muy rápido (cuatro clics seguidos): solo la última respuesta puede pintar el titular y la línea de estado. Test en la Task 3.
- La API responde 200 con un cuerpo de otra forma (por ejemplo `headline` de tres líneas): se trata como `invalid`, se usa el respaldo y la línea dice "sin conexión · datos locales". Test en la Task 2.
- Cambiar de idioma con ES/EN mientras hay una petición en vuelo: la respuesta del idioma anterior no se pinta. Test en la Task 3.
- Hacer clic en una pestaña, un enlace o el CV no dispara lumos maxima. Test en la Task 6.
- Hacer scroll hacia abajo y volver arriba: la varita y la capa revelada se ocultan y vuelven, y el pin sigue siendo uno solo después de cambiar de ruta. Test en la Task 7.

---

### Task 1: Contenido del hero (nombre completo, titulares, código revelado y respaldo)

**Files:**
- Modify: `src/content/schemas.ts` (agregar `fullName` a `profileSchema`; nuevo `heroContentSchema`)
- Modify: `src/content/read.ts` (`getHeroContent`, `getXraySnippets`)
- Create: `src/lib/profile-sections.ts`
- Create: `src/content/hero-fallback.ts`
- Modify: `content/es/profile.json`, `content/en/profile.json` (`"fullName": "Bayrol Muñoz"`)
- Create: `content/es/hero.json`, `content/en/hero.json`
- Create: `content/xray/whoami.txt`, `content/xray/stack.txt`, `content/xray/availability.txt`, `content/xray/drops.txt`
- Modify: `e2e/fixtures/content/{es,en}/profile.json` (agregar `fullName`); create `e2e/fixtures/content/{es,en}/hero.json` y `e2e/fixtures/content/xray/*.txt` (copias)
- Modify: `src/content/parity.test.ts` (agregar `"hero"` a la lista)
- Modify: `README.md` (nota: el contenido del hero existe aquí y en `portfolio-api/src/profile/content`; al editar uno hay que actualizar el otro)
- Test: `src/content/read.test.ts`, `src/content/hero-fallback.test.ts`

**Interfaces:**
- Produces:
  - `src/lib/profile-sections.ts`: `export const PROFILE_SECTIONS = ["whoami", "stack", "availability", "drops"] as const;`, `export type ProfileSection = (typeof PROFILE_SECTIONS)[number];`, `export type HeroSectionView = { headline: [string, string]; data: Record<string, unknown> };`
  - `heroContentSchema`: `z.object({ whoami: headline, stack: headline, availability: headline })` con `headline = z.tuple([line, line])` y `line = z.string().min(1).max(14)`. `type HeroContent`.
  - `getHeroContent(lang: Locale): HeroContent` (lee `content/<lang>/hero.json`).
  - `getXraySnippets(): Record<ProfileSection, string>` (lee `content/xray/<section>.txt`; si falta un archivo, lanza `Error` con la ruta).
  - `buildHeroFallback(lang: Locale, dict: Dictionary): Record<ProfileSection, HeroSectionView>` en `src/content/hero-fallback.ts` (`import "server-only"`).

- [ ] **Step 1: Write the failing tests**

En `read.test.ts`: `getHeroContent("es").whoami` es `["Bayrol Muñoz", "Backend."]`; un `hero.json` con una línea de 15 caracteres lanza `/Invalid content in content\/es\/hero.json/` (sigue el patrón de fixtures rotos de `src/content/__fixtures__/broken`); `getXraySnippets()` devuelve las cuatro claves y cada texto empieza con `// `.

En `hero-fallback.test.ts`:

```ts
const dict = getDictionary("es");
const fb = buildHeroFallback("es", dict);

it("uses the full name in whoami", () => {
  expect(fb.whoami.headline).toEqual(["Bayrol Muñoz", "Backend."]);
});
it("takes stack and availability headlines from hero.json", () => {
  expect(fb.stack.headline).toEqual(getHeroContent("es").stack);
  expect(fb.availability.headline).toEqual(getHeroContent("es").availability);
});
it("leads drops with the published drop with the highest order and counts the rest", () => {
  const published = getDrops("es").filter((d) => d.status === "published");
  const leader = published.reduce((a, b) => (b.order > a.order ? b : a));
  expect(fb.drops.headline).toEqual([leader.title, `+${published.length - 1} drops.`]);
});
it("lists the drops in data", () => {
  expect(fb.drops.data.items).toEqual(expect.arrayContaining([expect.objectContaining({ title: "Nexus Soft" })]));
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/content`
Expected: FAIL (`getHeroContent`, `getXraySnippets` y `buildHeroFallback` no existen).

- [ ] **Step 3: Add the content**

- `content/es/hero.json`: `{ "whoami": ["Bayrol Muñoz", "Backend."], "stack": ["NestJS + TS", "PostgreSQL."], "availability": ["Medellín", "Híbrido."] }`. En `en`, `availability` es `["Medellín", "Hybrid."]`. Son los mismos titulares que `portfolio-api/src/profile/content`.
- `content/xray/*.txt`: código **real**, de 15 a 30 líneas cada uno. La primera línea es `// <repo>/<ruta del archivo>`.
  - `whoami.txt`: `portfolio-api/src/profile/profile.controller.ts` (el método `getSection` completo, con sus decoradores).
  - `stack.txt`: `portfolio-api/src/app.module.ts`.
  - `availability.txt`: `portfolio-api/src/profile/profile.service.ts`.
  - `drops.txt`: Nexus Soft, `../nexus_soft`. Toma la política RLS por `empresa_id` y el código Prisma que fija `app.empresa_id` en la transacción. Usa **solo** líneas cuyo autor en `git -C ../nexus_soft blame --line-porcelain <archivo>` sea Bayrol Muñoz (compara con `git -C ../nexus_soft log --format='%an <%ae>' | sort -u` para identificar su autoría). Si algo no es suyo, elige otro fragmento suyo. Primera línea: `// nexus_soft/<ruta>`.

- [ ] **Step 4: Implement the schema change, `getHeroContent`, `getXraySnippets` and `buildHeroFallback`**

Datos del respaldo (los mismos titulares que la API, con datos armados desde el contenido existente):
- `whoami`: `headline` = `getHeroContent(lang).whoami`; `data` = `{ name: profile.fullName, role: dict.hero.role, availability: profile.availability }`.
- `stack`: `data` = un objeto `{ [category]: item names[] }` armado desde `getStack(lang)`.
- `availability`: `data` = `{ availability: profile.availability, contact: "/contact" }`.
- `drops`: líder = drop `published` con `order` más alto. Línea 2 = `dict.hero.dropsMore` con `{n}` reemplazado por la cantidad de los demás publicados; si `n` es 0, la línea 2 es `"Drop."`. `data` = `{ items: published.map(d => ({ title: d.title, key: d.summary, ...(d.metric && { metric: \`${d.metric.value} ${d.metric.label}\` }) })) }`.

Agrega `hero.dropsMore` a los diccionarios: ES y EN `"+{n} drops."`.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm test src/content src/i18n`
Expected: PASS, incluidas la paridad de contenido y la de diccionarios.

- [ ] **Step 6: Commit**

```bash
git add src/content src/lib/profile-sections.ts content e2e/fixtures/content src/i18n README.md
git commit -m "feat(hero): full name, per-route headlines, revealed code and local fallback"
```

### Task 2: Cliente de la API para `/profile` y el modelo de la línea de estado

**Files:**
- Modify: `src/lib/api-schemas.ts`, `src/lib/api.ts`
- Create: `src/lib/hero-status.ts`
- Modify: `src/i18n/dictionaries/{es,en}.json` (`hero.status.*`)
- Test: `src/lib/api.test.ts`, `src/lib/hero-status.test.ts`

**Interfaces:**
- Consumes: `ProfileSection` (Task 1).
- Produces:
  - `profileSectionSchema` (zod/mini): `{ section: z.enum(PROFILE_SECTIONS), lang: z.enum(["es", "en"]), headline: z.tuple([z.string().check(z.minLength(1)), z.string().check(z.minLength(1))]), data: z.record(z.string(), z.unknown()), updatedAt: z.string() }`; `type ProfileSectionResponse`.
  - `profilePath(section: ProfileSection, lang: Locale): string` → `/profile/${section}?lang=${lang}`.
  - `getProfileSection(section: ProfileSection, lang: Locale, timeoutMs = 8000): Promise<ProfileSectionResponse>`. `fetchParsed` gana un tercer parámetro opcional `init` que pasa a `fetchJson`.
  - `src/lib/hero-status.ts`:
    ```ts
    export type HeroFetchState =
      | { kind: "checking" }
      | { kind: "sending" }
      | { kind: "waking" }
      | { kind: "ok"; code: number; ms: number; cached: boolean }
      | { kind: "fallback"; reason: number | "timeout" | "network" | "invalid" };
    export type HeroStatusView = { code: string; detail: string[]; tone: "wait" | "live" | "local" };
    export function toHeroStatus(state: HeroFetchState, d: Dictionary["hero"]["status"]): HeroStatusView;
    ```

- [ ] **Step 1: Write the failing tests**

En `api.test.ts`, con el patrón existente (`vi.stubGlobal("fetch", ...)` y fake timers):
- `getProfileSection("stack", "es")` llama a `${apiUrl()}/profile/stack?lang=es` y devuelve el cuerpo parseado.
- No vence a los 7999 ms y vence con `status: "timeout"` a los 8000 ms.
- Un 200 con `headline` de tres elementos rechaza con `status: "invalid"`.
- Un 429 rechaza con `status: 429`.

En `hero-status.test.ts`, con `d = getDictionary("es").hero.status`, un caso por fila del spec:

```ts
expect(toHeroStatus({ kind: "checking" }, d)).toEqual({ code: d.checking, detail: [], tone: "wait" });
expect(toHeroStatus({ kind: "sending" }, d)).toEqual({ code: d.sending, detail: [], tone: "wait" });
expect(toHeroStatus({ kind: "waking" }, d)).toEqual({ code: d.waking, detail: [], tone: "wait" });
expect(toHeroStatus({ kind: "ok", code: 200, ms: 41.6, cached: false }, d))
  .toEqual({ code: "200 OK", detail: ["42 ms", "application/json"], tone: "live" });
expect(toHeroStatus({ kind: "ok", code: 200, ms: 3, cached: true }, d))
  .toEqual({ code: "200 OK", detail: [d.cached, "application/json"], tone: "live" });
expect(toHeroStatus({ kind: "fallback", reason: 429 }, d))
  .toEqual({ code: "429", detail: [d.tooMany, d.local], tone: "local" });
expect(toHeroStatus({ kind: "fallback", reason: 503 }, d))
  .toEqual({ code: "503", detail: [d.local], tone: "local" });
for (const reason of ["timeout", "network", "invalid"] as const)
  expect(toHeroStatus({ kind: "fallback", reason }, d)).toEqual({ code: d.offline, detail: [d.local], tone: "local" });
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/lib/api.test.ts src/lib/hero-status.test.ts`
Expected: FAIL.

- [ ] **Step 3: Add the dictionary strings and implement**

`hero.status` en ES: `checking "verificando"`, `sending "enviando"`, `waking "despertando la API…"`, `cached "caché"`, `tooMany "demasiadas peticiones"`, `local "datos locales"`, `offline "sin conexión"`. En EN: `"checking"`, `"sending"`, `"waking the API…"`, `"cache"`, `"too many requests"`, `"local data"`, `"offline"`. La latencia se redondea a entero.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test src/lib src/i18n`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib src/i18n
git commit -m "feat(hero): profile API client and honest status line model"
```

### Task 3: `useProfileRoute`, el estado de la ruta activa

**Files:**
- Create: `src/components/hero/useProfileRoute.ts`
- Test: `src/components/hero/useProfileRoute.test.tsx`

**Interfaces:**
- Consumes: `getProfileSection`, `profilePath`, `ApiError` (Task 2); `HeroFetchState` (Task 2); `ProfileSection`, `HeroSectionView` (Task 1); `apiUrl()` de `src/lib/env.ts`.
- Produces:
  ```ts
  export function useProfileRoute(lang: Locale, fallback: Record<ProfileSection, HeroSectionView>): {
    section: ProfileSection;
    view: HeroSectionView;
    fetchState: HeroFetchState;
    select: (section: ProfileSection) => void;
  };
  ```

Comportamiento:
- Estado inicial (servidor y primer render): `section: "whoami"`, `view: fallback.whoami`, `fetchState: { kind: "checking" }`.
- Al montar, se pide `whoami`.
- `select(s)` o el montaje pasan a `sending`. A los 2500 ms sin respuesta: `waking` y `view = fallback[s]`. Al llegar la respuesta: `view = { headline, data }` de la API y `ok` con `ms` medido con `performance.now()` desde antes del `fetch` hasta tener el cuerpo parseado. `cached` es `true` si la última entrada de `performance.getEntriesByName(apiUrl() + profilePath(s, lang))` tiene `transferSize === 0`. Si falla: `fallback` con `reason = error.status` y `view = fallback[s]`.
- Cada petición lleva un id. Solo la más reciente puede cambiar `view` o `fetchState`. Un cambio de `lang` también invalida las que estén en vuelo.

- [ ] **Step 1: Write the failing tests** con `renderHook`, fake timers y `fetch` simulado:
  - "starts on whoami with the local view and checking".
  - "shows the API headline and an ok state with the measured latency" (`performance.now` simulado con dos valores separados por 40 → `ms: 40`).
  - "goes waking with the local view at 2500 ms, then ok when the answer arrives at 5000 ms".
  - "falls back with reason 503 on a 503".
  - "falls back with reason 'invalid' on a malformed 200".
  - "only the last of four quick selections paints" (cuatro `select` seguidos que resuelven en orden inverso; al final `section` y `view` son los de la cuarta).
  - "ignores an in-flight answer after lang changes" (`rerender` con otro `lang` antes de resolver).
- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/components/hero/useProfileRoute.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `useProfileRoute`.**
- [ ] **Step 4: Run the tests to verify they pass** (mismo comando). Expected: PASS (7 tests).
- [ ] **Step 5: Commit**

```bash
git add src/components/hero/useProfileRoute.ts src/components/hero/useProfileRoute.test.tsx
git commit -m "feat(hero): route state with real latency, waking state and local fallback"
```

### Task 4: Superficie del hero (barra, titular por letras y línea de estado)

**Files:**
- Create: `src/components/hero/HeroStage.tsx` (cliente), `src/components/hero/RequestBar.tsx`, `src/components/hero/HeroHeadline.tsx`
- Create: `src/motion/hero/scramble.ts`
- Modify: `src/components/hero/Hero.tsx` (servidor: arma props y renderiza `HeroStage` con el resto como `children`), `src/components/hero/Hero.module.css`, `src/app/[lang]/page.tsx`
- Delete: `src/components/hero/SpecLabel.tsx`, `src/components/hero/Barcode.tsx`
- Modify: `src/i18n/dictionaries/{es,en}.json` (quitar el bloque raíz `spec`, que solo usa `SpecLabel`; `caseStudy.spec` se queda; agregar `hero.routes` y `cursor.send`)
- Test: `src/components/hero/Hero.test.tsx`, `src/motion/hero/scramble.test.ts`

**Interfaces:**
- Consumes: `useProfileRoute` (Task 3); `toHeroStatus` (Task 2); `buildHeroFallback`, `getXraySnippets` (Task 1).
- Produces:
  - `Hero({ profile, dict, lang, fallback, xray })`. `page.tsx` pasa `lang`, `fallback={buildHeroFallback(lang, dict)}` y `xray={getXraySnippets()}`.
  - `HeroStage({ lang, dict, fullName, fallback, xray, children })` (`"use client"`), envuelto en `HeroKinetic` con `rebuildKey={view.headline.join("|")}`. Pone `data-wand` en la sección.
  - `RequestBar({ section, onSelect, status, lang, dict })`: verbo `GET`; URL visible `aria-hidden` (`${apiUrl()}/profile/` más la ruta, que se escribe letra por letra salvo con reduced motion); `role="tablist"` con `aria-label={dict.hero.routes}`; cuatro `button role="tab"` con texto `/<section>`, `aria-selected`, `tabIndex` móvil (0 solo en la activa), flechas izquierda/derecha y `data-cursor="send"`; línea de estado `<p data-hero-status>` con `code` y `detail` unidos por `·`.
  - `HeroHeadline({ lines, accessibleName })`: `h1` con `<span className="visually-hidden">{accessibleName}</span>` y las líneas `aria-hidden` en `<span data-kinetic="L1">` y `<span data-kinetic="L2">`. Cada letra va en `<span className="char">`; los espacios son ` `; el `.` final de la línea 2 lleva además `data-kinetic-dot` (color de acento). La línea 2 lleva el contorno morado actual de `.outline`. Aparte, un `<p className="visually-hidden" aria-live="polite">` con `lines.join(" ")`.
  - `scrambleChars(chars: HTMLElement[], opts?: { charMs?: number; startMs?: number }): () => void` en `scramble.ts`: cada letra muestra glifos al azar (`A–Z`, `0–9`, `/{}#<>`) hasta `startMs + i * charMs` (por defecto 140 y 28) y luego su texto final. Devuelve una función que cancela y deja el texto final. `HeroHeadline` la llama cuando cambian las líneas (no en el primer render) y nunca con reduced motion.
  - `dict.hero.routes`: ES `"Rutas de la API"`, EN `"API routes"`. `dict.cursor.send`: ES `"ENVIAR"`, EN `"SEND"`.

- [ ] **Step 1: Write the failing tests**

`Hero.test.tsx`, reescrito (el fixture de perfil gana `fullName: "Bayrol Muñoz"`; `fallback` armado a mano con titulares conocidos):
- "names the h1 after the full name and the localized role": EN `"Bayrol Muñoz — backend developer"`, ES `"Bayrol Muñoz — desarrollador backend"`.
- "renders the whoami fallback headline as chars": 19 elementos en `[data-kinetic] .char` para `["Bayrol Muñoz", "Backend."]` (los espacios no cuentan: usa ` ` dentro de su propio span sin la clase `char`), y el último lleva `data-kinetic-dot`.
- "renders four route tabs with whoami selected": `getAllByRole("tab")` tiene los nombres `/whoami`, `/stack`, `/availability` y `/drops`, y solo `/whoami` tiene `aria-selected="true"`.
- "starts with the checking status": `[data-hero-status]` contiene `dict.hero.status.checking`.
- "no longer renders the SPEC label": `queryByText("MODEL")` es null.
- Se mantienen los tests de disponibilidad, CV, tagline y pie.

`scramble.test.ts` (fake timers): a los 100 ms ninguna letra tiene su texto final; a los `140 + 28 * n` ms todas lo tienen; cancelar deja el texto final al instante.

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/components/hero src/motion/hero/scramble.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement the components, remove SpecLabel and Barcode, update the dictionaries and wire `page.tsx`**

Layout (desde 768 px), en la línea de la variante D del preview: barra a todo el ancho arriba, línea de estado debajo, titular centrado en el espacio que sobra con `font-size: min(15vw, 30svh)` y `line-height: .86`, tagline y CTA abajo, pie al final. En móvil, flujo vertical; la URL visible se oculta y las pestañas hacen scroll horizontal sin barra visible. Se mantiene el sistema de escala actual del hero (`--u`, `--t`) donde aplique; si ya no aplica, quítalo.

- [ ] **Step 4: Run the tests, typecheck and lint**

Run: `pnpm test && pnpm typecheck && pnpm lint`
Expected: PASS y sin errores. Los tests de `heroTimeline` usan su propio fixture, así que siguen pasando hasta que la Task 5 los cambie.

- [ ] **Step 5: Commit**

```bash
git add -A src/components/hero src/motion/hero/scramble.ts src/motion/hero/scramble.test.ts "src/app/[lang]/page.tsx" src/i18n
git commit -m "feat(hero): request bar, per-route headline and status line; drop the SPEC label"
```

### Task 5: Pin cinético para cualquier titular

**Files:**
- Modify: `src/motion/hero/heroTimeline.ts`, `src/motion/hero/HeroKinetic.tsx`
- Test: `src/motion/hero/heroTimeline.test.ts`

**Interfaces:**
- Consumes: el DOM de `HeroHeadline` (Task 4): `[data-kinetic] .char` y `[data-kinetic-dot]`; `[data-hero-cta]`; `[data-hero-foot]`.
- Produces:
  - `getHeroGlyphs(root: HTMLElement): HTMLElement[]` (reemplaza a `splitHeroChars`; el hero ya no usa SplitText).
  - `scatterFor(i: number, n: number): { x: number; y: number; r: number; s: number }`, determinista:
    ```ts
    const frac = (v: number) => v - Math.floor(v);
    x = 0.12 + 0.76 * frac(i * 0.618034);
    y = 0.3 + 0.5 * frac(i * 0.414214 + 0.37);
    r = ((i * 47) % 161) - 80;          // −80…80
    s = 0.65 + 1.1 * frac(i * 0.381966); // 0.65…1.75
    ```
  - `HeroKinetic` gana la prop `rebuildKey: string` y su efecto depende de `[mode, rebuildKey]`. Se quitan las ramas de `[data-spec-label]`.

- [ ] **Step 1: Update the tests**

El fixture renderiza `L1`/`L2` con letras ya separadas en spans (19 letras para "BAYROL MUÑOZ"/"BACKEND."). Cambios:
- "collects every glyph and has a positive duration": `getHeroGlyphs(root).length === 19` y `tl.duration() > 0`.
- El test de rotación y escala se mantiene (±90°, 0.6–1.8) y se repite con titulares de 8 y de 26 letras.
- Nuevo: "scatterFor is deterministic and stays on stage": para `n = 26`, cada `i` cumple `x ∈ [0.12, 0.88]`, `y ∈ [0.3, 0.8]` y dos llamadas dan lo mismo.
- Se mantienen la salida hacia arriba a la izquierda y el pie sin tocar; se quitan las aserciones sobre la etiqueta SPEC.

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/motion/hero`
Expected: FAIL.

- [ ] **Step 3: Implement** `getHeroGlyphs`, `scatterFor` y `rebuildKey`.
- [ ] **Step 4: Run them to verify they pass** (mismo comando). Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/motion/hero
git commit -m "feat(hero): kinetic pin works for any headline length"
```

### Task 6: Capa revelada y la varita Lumos

**Files:**
- Create: `src/components/hero/XrayLayer.tsx`, `src/lib/xray-highlight.ts`
- Create: `src/motion/lumos/lumosMath.ts`, `src/motion/lumos/LumosWand.tsx`, `src/motion/lumos/Lumos.module.css`
- Modify: `src/components/hero/HeroStage.tsx` (montar `XrayLayer` y `LumosWand`)
- Modify: `src/motion/cursor/resolveCursorLabel.ts`, `src/motion/cursor/Cursor.tsx` (ocultar el cursor propio dentro de `[data-wand]`, salvo sobre `[data-cursor]`, `a` y `button`)
- Modify: `src/i18n/dictionaries/{es,en}.json` (`hero.lumos.hint`, `hero.lumos.maxima`)
- Test: `src/lib/xray-highlight.test.ts`, `src/motion/lumos/lumosMath.test.ts`, `src/motion/lumos/LumosWand.test.tsx`, `src/motion/cursor/resolveCursorLabel.test.ts`

**Interfaces:**
- Consumes: `view`, `section` y `xray` de `HeroStage` (Tasks 3 y 4); `useMotion()`.
- Produces:
  - `XrayLayer({ lines, code, data, ref })`: `aria-hidden`, `inert`, la misma caja que la superficie. Contiene la copia del titular en contorno lavanda con líneas guía punteadas (sin `data-kinetic`, para que el pin no la tome), la retícula morada fina y un `<pre>` con `code`, una línea en blanco y `JSON.stringify(data, null, 2)`, resaltado con `highlightXray`. Su máscara se lee de las variables `--lumos-x`, `--lumos-y` y `--lumos-r`: `radial-gradient(circle var(--lumos-r) at var(--lumos-x) var(--lumos-y), #000 30%, rgba(0,0,0,.55) 62%, transparent 100%)`. La barra, el tagline y la CTA no se copian en la capa (cambio menor frente al spec, para no duplicar elementos interactivos).
  - `highlightXray(text: string): Array<{ text: string; tone: "plain" | "keyword" | "value" }>`: `keyword` para palabras de una lista fija (`@Get @Controller @Module @Injectable import export class return const async await SELECT FROM WHERE INSERT INTO CREATE POLICY USING BEGIN COMMIT SET LOCAL`); `value` para strings entre comillas y números.
  - `lumosMath.ts`: `wandScale(width): number`, `lightRadius(width, height, boost, t): number` = `(clamp(width * .15, 130, 250) + boost * Math.hypot(width, height)) * (1 + .035 * Math.sin(3 * t))`, `idlePoint(t, width, height): { x; y }` = `{ x: width * (.4 + .22 * sin(.6t)), y: height * (.5 + .07 * sin(1.1t)) }`, `tiltFor(vx): number` = `50 + clamp(vx * 1.5, -26, 26)`, y `type Mote = { x; y; vx; vy; life; r; phase; decay }` con `stepMotes(motes: Mote[], t: number): Mote[]` (mueve, resta `decay` a `life` y descarta las que llegan a 0 o menos).
  - `LumosWand({ stageRef, xrayRef, dict })` (`"use client"`):
    - Modo: `reduced` → estático; `finePointer` → sigue al puntero; si no → automático.
    - Movimiento: con puntero, suavizado 0.12 por cuadro hacia el puntero. Sin puntero en el hero, o tras 4 s quieto, sigue `idlePoint`. En modo estático queda fijo en `idlePoint(0)`; con puntero fino se mueve directo al cursor, sin suavizado.
    - Dibujo (todo `aria-hidden`): el SVG se crea una vez, siguiendo la varita del preview: vara con degradado cilíndrico y vetas, casquillo morado y filo lavanda, empuñadura en espiral, pomo con gema, sombra difuminada desplazada, destello horizontal y halo en la punta, y un grupo de 48 círculos que se reciclan para las motas. Cada cuadro solo cambia `transform`, `r`, `cx`, `cy` y `opacity`.
    - La varita se inclina con `tiltFor(velocidad horizontal)` y escala con `wandScale`.
    - Máscara: cada cuadro escribe `--lumos-x`, `--lumos-y` y `--lumos-r` en `xrayRef`.
    - Lumos maxima: `pointerdown` en el escenario cuyo destino no esté dentro de `a, button, [role=tab]` pone `boost` en 1 durante 1400 ms. Con reduced motion el cambio es instantáneo.
    - Etiquetas junto al pomo: `dict.hero.lumos.hint` y, mientras dura el boost, `dict.hero.lumos.maxima`. ES `"lumos · clic para ver todo"` y `"lumos maxima"`; EN `"lumos · click to see it all"` y `"lumos maxima"`.
    - Se oculta (opacidad 0, transición de 200 ms, en la varita y en la capa) cuando `window.scrollY > 8`, y vuelve al regresar arriba.
    - El bucle `requestAnimationFrame` corre solo si el escenario está en pantalla (`IntersectionObserver`) y la pestaña visible.
  - `isWandZone(target: Element | null): boolean` en `resolveCursorLabel.ts`; con `true`, `Cursor` oculta su etiqueta.

- [ ] **Step 1: Write the failing tests**
  - `lumosMath.test.ts`: `wandScale(500) === 1.2`, `wandScale(1440) === 1.5`, `wandScale(3000) === 1.85`; `lightRadius(1440, 900, 0, 0) === 216`; `lightRadius(1440, 900, 1, 0) > 1800`; `tiltFor(100) === 76`, `tiltFor(-100) === 24`; `stepMotes` descarta una mota con `life` 0.005 y `decay` 0.01.
  - `xray-highlight.test.ts`: `highlightXray("@Get('x') return 5")` devuelve `@Get` como `keyword`, `'x'` y `5` como `value`, y unir todos los `text` da el texto original.
  - `LumosWand.test.tsx` (jsdom; `useMotion` simulado con `finePointer: true`): `pointerdown` sobre un `div` del escenario deja `--lumos-r` por encima de 1000 px tras avanzar 700 ms; `pointerdown` sobre un `button` y sobre un `[role=tab]` no lo cambia; con `reduced: true` no se programa ningún `requestAnimationFrame` hasta que llega un `pointermove`.
  - `resolveCursorLabel.test.ts`: `isWandZone` es `true` para un `span` dentro de `[data-wand]`, y `false` para un `button` dentro de `[data-wand]` y para un nodo fuera.
- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/motion/lumos src/lib/xray-highlight.test.ts src/motion/cursor`
Expected: FAIL.

- [ ] **Step 3: Implement** `XrayLayer`, `highlightXray`, `lumosMath`, `LumosWand` y el cambio del cursor; agrega los textos a los diccionarios.
- [ ] **Step 4: Run the whole unit suite, typecheck and lint**

Run: `pnpm test && pnpm typecheck && pnpm lint`
Expected: PASS y sin errores.

- [ ] **Step 5: Check it by eye** con `pnpm dev` en `http://localhost:3000/es`, con la API local corriendo (`pnpm start:dev` en `../portfolio-api`) y sin ella. Compara con el preview D/Lumos: la varita sigue al cursor, revela código y JSON, maxima con clic, desaparece al hacer scroll y la línea de estado dice la verdad en los dos casos.
- [ ] **Step 6: Commit**

```bash
git add src/components/hero src/lib/xray-highlight.ts src/lib/xray-highlight.test.ts src/motion/lumos src/motion/cursor src/i18n
git commit -m "feat(hero): Lumos wand reveals the code behind each route"
```

### Task 7: E2E, Lighthouse y cierre

**Files:**
- Modify: `e2e/hero.spec.ts`, `e2e/cursor.spec.ts`
- Test: `pnpm e2e`, Lighthouse CI

**Interfaces:**
- Consumes: el DOM de las Tasks 4 a 6 (`[data-hero]`, `[data-wand]`, `[data-hero-status]`, `role="tab"`, `--lumos-r`).

- [ ] **Step 1: Update and add the e2e tests**

Para simular la API: `page.route("**/profile/**", (route) => route.fulfill({ status, headers: { "access-control-allow-origin": "*", "content-type": "application/json" }, body }))`, igual que `e2e/status.spec.ts`.

`hero.spec.ts`:
- Pin: el conteo de `[data-kinetic] .char` pasa de 7 a 19; el nombre accesible del h1 se compara con `/Bayrol Muñoz/`.
- "switching to /stack paints the API headline and a real 200": la respuesta simulada trae `headline: ["Mock", "Stack."]`; tras el clic en la pestaña `/stack`, la región viva contiene `"Mock Stack."` y `[data-hero-status]` contiene `"200 OK"` y `"ms"`.
- "a 500 falls back to local data and says so": el status contiene `"500"` y `"local data"`; el titular es el de `content/en/hero.json` para `stack`.
- "a hanging API shows waking, then offline local data": no se responde nunca; antes de 4 s el status contiene `"waking the API"`; antes de 10 s contiene `"offline"` y `"local data"`.
- "the wand hides on scroll and returns at the top, and the pin survives a route switch": cambia a `/stack`, baja 0.6 alturas de pantalla (`[data-wand] svg` con opacidad 0), vuelve arriba (opacidad 1) y comprueba que sigue habiendo un solo `.pin-spacer:has([data-hero])`.
- "clicking the stage casts lumos maxima": clic en el titular; `--lumos-r` del contenedor de la capa revelada por encima de 1000 px.
- `@reduced`: sin pin; `[data-wand] svg` presente y con la misma transformación en dos lecturas separadas 500 ms.
- `@mobile`: 19 letras, sin pin.

`cursor.spec.ts`: "shows SCROLL over the hero" pasa a "hides the cursor label over the hero stage and shows SEND over a route tab".

- [ ] **Step 2: Run the e2e suite**

Run: `pnpm e2e`
Expected: todos los proyectos en PASS.

- [ ] **Step 3: Run Lighthouse**

Run: `pnpm build && pnpm exec lhci autorun`
Expected: cumple las aserciones de `lighthouserc.json` (rendimiento ≥ 0.85, accesibilidad ≥ 0.95, LCP < 2500 ms) en `/en` y `/es`.

- [ ] **Step 4: Commit**

```bash
git add e2e
git commit -m "test(hero): e2e for routes, honest fallback, wand and pin"
```
