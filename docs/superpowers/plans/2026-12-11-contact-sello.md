# CONTACT con la dirección "Sello" — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la sección 04 CONTACT tenga la palabra CONTACTO en contorno a todo el ancho como título, el formulario como un bloque cobalto montado sobre ella, los canales en una ficha y una franja de datos reales, y que la palabra se rellene letra por letra mientras se envía el mensaje.

**Architecture:** Un componente cliente nuevo, `ContactWord`, ajusta la palabra a una fila con `fitSize`/`fitWdth` (los de DROPS) y escribe `--fs` y `--wd`; cada letra lleva su índice en `--i`. `ContactForm` cambia de piel (sin terminal) pero no de lógica, y sigue publicando su estado en `data-state` del `<form>`. El relleno es solo CSS: `Contact.module.css` lee ese estado con `:has()` y enciende las letras con retrasos por índice.

**Tech Stack:** Astro 6 con islas React 19 (`HomePage` va con `client:load`), CSS Modules, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-11-contact-sello-design.md` · Maqueta: `design/brutalismo/contact-sello.html`.

## Global Constraints

- Paleta y fuentes de `src/styles/tokens.css`: fondo `--bg`, cobalto `--acc` `#1f3cc4` (relleno del bloque), `--acc-line` `#2f54ff` (bordes), `--acc-2` `#8b9dff` (texto cobalto), azul noche `#151c3f` al pasar el cursor por una casilla. Anybody 900 para la palabra y los valores, JetBrains Mono para etiquetas, Inter para el texto. Esquinas rectas, bordes de 2 px, sin sombras desplazadas.
- La palabra: `dict.nav.contact` en mayúsculas, una sola fila, contorno `--ink-3` de `max(1.5px, 0.007em)`; rellena es `--ink`. `04` en mono `--acc-2` sobre la primera letra. Su nombre accesible es "04 Contacto" / "04 Contact", una vez.
- Tope de la palabra desde 1024 px: font-size ≤ 39 % de `window.innerHeight`. Por debajo de 1024 px manda el ancho.
- El bloque sube sobre la palabra `calc(var(--fs) * -0.3)` desde 1024 px, columnas 6–12 (7–12 entre 1024 y 1279 px). Por debajo de 1024 px: palabra, intro, bloque, ficha, en ese orden.
- Relleno: `sending` → las 5 primeras letras con `transition-delay: calc(var(--i) * 140ms)`; `sent` → todas con `calc(var(--i) * 90ms)`; cualquier otro estado → todas apagadas con `calc((var(--n) - 1 - var(--i)) * 60ms)`. Transición de 0.28 s. Con `prefers-reduced-motion: reduce`, sin transición ni retraso.
- No cambia la lógica de `ContactForm` (validación, errores, campo trampa, `Ctrl/⌘ + Enter`, envío doble, `unavailable`, foco).
- Se conservan `id="contact"`, `aria-labelledby="contact-title"`, `data-cursor="write"` en la sección, `#contact-form-slot`, `[data-contact-card]`, `data-state`, `data-outcome`, `data-api-state`, `data-contact-receipt`, los id `cf-*`.
- Toda clave del diccionario se cambia en `en.json` y `es.json` a la vez (`dictionaries.test.ts` lo vigila).
- No se hacen commits sin que bmunoz lo pida; cuando lo pida, sin línea `Co-Authored-By`. Los pasos "Punto de commit" solo marcan dónde cortar.

## Review Focus

- **La fuente llega tarde o cambia el tamaño de la ventana:** la palabra se vuelve a medir y sigue de borde a borde sin salirse. Test de `loadingdone` en Task 1 y e2e a 1440 y 320 px en Task 3.
- **La API responde al instante:** el estado pasa de `sending` a `sent` antes de que se enciendan las cinco primeras letras; la palabra igual termina llena. e2e con respuesta 202 inmediata en Task 3.
- **La API está caída desde el principio:** el bloque se ve gris, los campos deshabilitados, el enlace al correo visible y la palabra en contorno. e2e en Task 3.
- **1024×768, la pantalla más baja de escritorio:** la sección cabe en una pantalla y LINKEDIN, GITHUB y CV no parten su valor. e2e en Task 3.
- **Movimiento reducido:** las letras no tienen transición. e2e `@reduced` en Task 3.

---

### Task 1: `ContactWord`, la palabra ajustada a una fila

**Files:**
- Create: `src/components/sections/ContactWord.tsx`
- Create: `src/components/sections/ContactWord.test.tsx`
- Modify: `src/components/sections/Contact.module.css` (solo las reglas `.word`, `.num`, `.letters`, `.letter`; el resto en Task 3)

**Interfaces:**
- Consumes: `fitSize(box: { width: number; height: number }, widestAt50: number, rows: number): number`, `fitWdth(widthAt: (wdth: number) => number, avail: number): number` y `WDTH_MIN` de `@/motion/drops/fitRows`.
- Produces: `ContactWord({ id, num, word }: { id: string; num: string; word: string }): JSX.Element`. Renderiza `<h2 id={id} data-contact-word>` con `<span>{num}</span>`, la palabra completa en `<span className="visually-hidden">` y un `<span data-letters aria-hidden="true">` con una `<span data-letter style={{ "--i": i }}>` por letra. Escribe `--fs` (px), `--wd` y `--n` (cantidad de letras) en el `h2`, y `data-fit` cuando midió.

- [ ] **Step 1: Escribir los tests que fallan**

En `ContactWord.test.tsx`, con el mismo `document.fonts` falso que `DropTitle.test.tsx`:

```tsx
it("reads the word once: its number and the hidden copy, letters presentational", () => {
  render(<ContactWord id="contact-title" num="04" word="Contacto" />);
  expect(screen.getByRole("heading", { level: 2 })).toHaveAccessibleName("04 Contacto");
  const letters = document.querySelectorAll("[data-letter]");
  expect([...letters].map((l) => l.textContent).join("")).toBe("CONTACTO");
  expect((letters[3] as HTMLElement).style.getPropertyValue("--i")).toBe("3");
  expect(document.querySelector("[data-letters]")).toHaveAttribute("aria-hidden", "true");
});

it("measures again whenever a font finishes loading, and stops listening on unmount", async () => {
  const { unmount } = render(<ContactWord id="t" num="04" word="Contact" />);
  await act(async () => {});
  expect(loadingdone()).toBe(1);
  const remove = vi.spyOn(fonts, "removeEventListener");
  unmount();
  expect(remove.mock.calls.some((c) => c[0] === "loadingdone")).toBe(true);
});
```

- [ ] **Step 2: Correrlos y ver que fallan**

Run: `pnpm test src/components/sections/ContactWord.test.tsx`
Expected: FAIL, no existe `./ContactWord`.

- [ ] **Step 3: Implementar `ContactWord` en `ContactWord.tsx`**

Mismo patrón que `DropTitle` (medir tras `document.fonts.ready`, volver a medir en `loadingdone` y con un `ResizeObserver` sobre el `h2`, `requestAnimationFrame` para agrupar, limpieza al desmontar), con una sola fila. Las letras son `[...word.toUpperCase()]`; el estilo de cada una se pasa como `{ "--i": i } as React.CSSProperties`, y `--n` va en el `h2` desde el render. La medida (`h` es el `h2`, `letters` el `[data-letters]`):

```ts
const width = h.clientWidth;
const cap = window.matchMedia("(min-width: 1024px)").matches ? window.innerHeight * 0.39 : Infinity;
letters.style.setProperty("--wd", String(WDTH_MIN));
h.style.setProperty("--fs", "100px");
const size = Math.min(cap, fitSize({ width, height: Infinity }, letters.offsetWidth, 1));
h.style.setProperty("--fs", `${size}px`);
letters.style.setProperty("--wd", String(fitWdth((wd) => { letters.style.setProperty("--wd", String(wd)); return letters.offsetWidth; }, width)));
```

`[data-letters]` es `display: block; width: max-content` para que `offsetWidth` mida las letras y no la caja. En `Contact.module.css`: `.letters` con `font: 900 var(--fs, 18vw)/0.74 var(--font-anybody)`, `font-variation-settings: "wdth" var(--wd, 100)`, `white-space: nowrap`, oculta (`opacity: 0`) hasta que el `h2` tenga `data-fit`; `.letter` con `color: transparent` y el contorno de las Global Constraints. `04` en `position: absolute`, encima de la primera letra.

- [ ] **Step 4: Correr los tests y ver que pasan**

Run: `pnpm test src/components/sections/ContactWord.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 5: Punto de commit** — `feat(contact): fit the CONTACT word to one row`

---

### Task 2: `ContactForm` como el bloque sello

**Files:**
- Modify: `src/components/live/ContactForm.tsx`
- Modify: `src/components/live/ContactForm.module.css` (se reescribe; se van las reglas de la terminal)
- Modify: `src/components/live/ContactForm.test.tsx:151-168`
- Modify: `src/i18n/dictionaries/es.json`, `src/i18n/dictionaries/en.json`

**Interfaces:**
- Consumes: nada de Task 1.
- Produces: el `<form>` sigue siendo la raíz, con `data-state` (`idle | sending | sent | error | rate-limited | unavailable`) y el estado de la API sale tal cual en `data-api-state` de la cabecera del bloque (el bloque gris se apoya en `data-state="unavailable"`). Ocupa el alto de su contenedor (`height: 100%`, columna flex; el mensaje crece con `flex: 1`).

- [ ] **Step 1: Ajustar los tests**

Reemplazar "counts message characters and switches to INSERT…" por:

```tsx
it("counts message characters as 0 / 2000", () => {
  const { container } = renderForm();
  fireEvent.change(screen.getByLabelText(dict.contact.message), { target: { value: "Hola" } });
  expect(container).toHaveTextContent("4 / 2000");
  expect(container.querySelector("[data-mode]")).toBeNull();
});
```

Renombrar "shows the live API state in the window bar" a "shows the live API state in the block head" (las aserciones no cambian). Agregar:

```tsx
it("names the block after the endpoint and sends with the site's ENVIAR cursor", () => {
  const { container } = renderForm();
  expect(container.querySelector("[data-block-head]")).toHaveTextContent(`${dict.contact.message} · POST /contact`);
  expect(screen.getByRole("button", { name: dict.contact.send })).toHaveAttribute("data-cursor", "send");
  expect(container).not.toHaveTextContent("EOF");
});
```

- [ ] **Step 2: Correrlos y ver que fallan**

Run: `pnpm test src/components/live/ContactForm.test.tsx`
Expected: FAIL en los tres tests nuevos o renombrados; los demás pasan.

- [ ] **Step 3: Cambiar la piel en `ContactForm.tsx`**

Se van: las luces y el título `contact.sh`, la línea de prompt, el comentario `# hint`, la línea vacía, `<<EOF`/`EOF`, la barra de estado (modo INSERT/NORMAL, el estado `focused` y sus `onFocus`/`onBlur`). La cabecera pasa a ser `<p data-block-head aria-hidden="true">` con `{c.message} · POST /contact` a la izquierda y el `data-api-state` de hoy a la derecha. Cada campo: `<label>` arriba e input debajo, sin el `?`. Nombre y Correo comparten fila desde 1024 px. Debajo del botón: `<kbd>Ctrl</kbd> + <kbd>Enter</kbd> {c.shortcut} · {n} / {MESSAGE_MAX}`. El botón de envío lleva `data-cursor="send"` y su texto sin `⏎`. Con `sent`, el comprobante (sin la línea `# receipt.hint`) y "Escribir otro mensaje" reemplazan a los campos dentro del mismo bloque.

- [ ] **Step 4: Reescribir `ContactForm.module.css`**

Valores de la maqueta: bloque con fondo `var(--acc)`, borde `2px solid var(--acc-line)`, texto `#fff`; etiquetas en mono 11 px, `letter-spacing: 0.14em`, color `#d4dafb` (blanco al enfocar el campo); inputs sin borde salvo `border-bottom: 2px solid #ffffff73`, texto Inter 17 px blanco, placeholder `#ffffffa8`, al enfocar línea blanca de 2 px más una sombra de 2 px; botón fondo `#fff`, texto `var(--bg)`, alto 52 px, al pasar el cursor fondo `var(--bg)` y texto blanco con `translateY(-2px)`, al presionar `translateY(1px)`, foco con `outline: 2px solid var(--ink)` (el cobalto del anillo general no se ve sobre cobalto). Errores en mono 12 px blanco con `×` en `#ffb4b4`. Comprobante: filas en blanco sobre cobalto, `dt` en `#d4dafb`, 202 en `#9ff0c0`, barras en blanco, sello con borde de 3 px blanco y texto blanco en Anybody 900 `wdth` 70 (se mantiene la animación `stamp` y su versión quieta con movimiento reducido). `[data-state="unavailable"]`: fondo `var(--paper)`, borde y líneas `var(--line)`, etiquetas `var(--ink-label)`, botón sin relleno en `var(--ink-3)`. Por debajo de 520 px el botón ocupa todo el ancho y se oculta la ayuda de teclado.

- [ ] **Step 5: Quitar las claves que ya no usa nadie**

En los dos diccionarios: `contact.prompt`, `contact.command`, `contact.hint`, `contact.chars`, `contact.receipt.hint`. Antes, confirmar que no queda ningún uso: `grep -rn "contact\.\(prompt\|command\|hint\|chars\)\|receipt\.hint" src e2e` no debe devolver nada.

- [ ] **Step 6: Correr los tests, el chequeo de tipos y lint**

Run: `pnpm test src/components/live src/i18n && pnpm typecheck && pnpm lint`
Expected: PASS, sin errores.

- [ ] **Step 7: Punto de commit** — `feat(contact): set the form as a flat cobalt block`

---

### Task 3: La sección: palabra, sello, ficha, franja y relleno

**Files:**
- Modify: `src/components/sections/Contact.tsx`
- Modify: `src/components/sections/Contact.module.css`
- Modify: `src/i18n/dictionaries/es.json`, `src/i18n/dictionaries/en.json`
- Modify: `e2e/page.spec.ts:278-300`, `e2e/live.spec.ts` (tests nuevos al final), `e2e/cursor.spec.ts` (sin cambios esperados; correrlo)

**Interfaces:**
- Consumes: `ContactWord` (Task 1); `ContactForm` con `data-state` en el `<form>` (Task 2); `MedellinClock` de `@/components/layout/MedellinClock`; `CopyEmail` y `linkLabel` como hoy.
- Produces: el marcado final de la sección; los e2e lo usan por `[data-contact-word] [data-letter]`, `[data-contact-card]` y `[data-contact-value]` (el valor de cada casilla).

- [ ] **Step 1: Escribir los e2e que fallan**

En `e2e/live.spec.ts`, con el `cors` y las rutas de `/status` que ya usa el archivo:

```ts
const letters = (page: Page) => page.locator("[data-contact-word] [data-letter]");
const INK = "rgb(237, 237, 240)";
const EMPTY = "rgba(0, 0, 0, 0)";

test("the word fills while the message goes out and stays filled when it lands", async ({ page }) => {
  // rutas: /status ONLINE como el test de envío; /contact responde 202 al instante
  await page.goto("/en");
  const slot = page.locator("#contact-form-slot");
  // llenar Name, Email, Message como el test de envío
  await slot.getByRole("button", { name: "Send message" }).click();
  await expect(letters(page).last()).toHaveCSS("color", INK);
  await expect(letters(page).first()).toHaveCSS("color", INK);
});

test("the word empties again when the send fails", async ({ page }) => {
  // igual, pero /contact responde 500
  await expect(slot.getByRole("status")).toHaveText("Something went wrong. Please try again.");
  await expect(letters(page).first()).toHaveCSS("color", EMPTY);
});

test("the word stays outlined while the API is down", async ({ page }) => {
  await page.route("**/status", (r) => r.abort());
  await page.goto("/en");
  await expect(page.locator('#contact-form-slot input[name="email"]')).toBeDisabled();
  await expect(letters(page).first()).toHaveCSS("color", EMPTY);
});

test("letters change at once under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(letters(page).first()).toHaveCSS("transition-duration", "0s");
});
```

En `e2e/page.spec.ts`, renombrar "the contact terminal fits a phone…" a "the contact section fits a phone without horizontal scroll" y agregar que la palabra no se sale: `(await page.locator("[data-contact-word] [data-letters]").boundingBox())!` con `x + width <= 320`. Agregar:

```ts
for (const [w, h] of [[1440, 900], [1024, 768]] as const) {
  test(`contact is one screen at ${w}×${h} and channel values stay on one line`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/es");
    const section = page.locator("#contact");
    await section.scrollIntoViewIfNeeded();
    expect((await section.boundingBox())!.height).toBeLessThanOrEqual(h + 1);
    const word = (await page.locator("[data-contact-word] [data-letters]").boundingBox())!;
    expect(word.x + word.width).toBeLessThanOrEqual(w);
    for (const v of await page.locator("[data-contact-value]").all())
      expect(await v.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}
```

El test "contact card shows readable links and copies the email" queda igual (sigue buscando `[data-contact-card]`, los `href` y COPY).

- [ ] **Step 2: Correrlos y ver que fallan**

Run: `pnpm exec playwright test e2e/live.spec.ts e2e/page.spec.ts -g "word|contact"`
Expected: FAIL; no existe `[data-contact-word]`.

- [ ] **Step 3: Rearmar `Contact.tsx`**

Orden del marcado: `<section id="contact" className={`${sectionClass} ${s.contact}`} aria-labelledby="contact-title" data-cursor="write">` → tres `<span aria-hidden>` para las líneas de cobalto → `<ContactWord id="contact-title" num="04" word={dict.nav.contact} />` → `<div className={s.body}>` con `<div className={s.side}>` (intro y la ficha `<ul data-contact-card>`) y `<div id="contact-form-slot">` → `<p className={s.strip}>` con `{dict.nav.poster.place}`, `{c.localTime} <MedellinClock />` y `{c.replyNote}`. Las casillas: CORREO (`c.email` en mayúsculas, `mailto:`, flecha `→`, `CopyEmail` como hermano del enlace, no dentro), LINKEDIN (`linkLabel`, `↗`, pestaña nueva), GITHUB (`linkLabel`, `↗`), CV (`c.downloadCv`, `↓`, `download`, `data-cursor="cv"`). Cada valor en `<span data-contact-value>`. Se borran `SectionHeader` (de este archivo), `.lead`, `.card`, `.head`, `.tile` y `dict.contact.title`.

- [ ] **Step 4: Diccionarios**

Agregar `contact.localTime` ("Hora local" / "Local time") y `contact.replyNote` ("Respuesta al correo que dejes" / "Reply goes to the email you leave"); quitar `contact.title`.

- [ ] **Step 5: El CSS de la sección y el relleno en `Contact.module.css`**

Desde 1024 px: la sección mide `min-height: 100svh`, cambia el relleno de `sectionClass` por `padding: calc(var(--nav-h) + 8px) var(--gutter) 0` (si no, a 1024×768 no cabe) y es una columna flex con la franja al fondo (`margin-top: auto`); `.body` es una rejilla de 12 columnas con `gap: 0 32px`, `.side` en 1–5 con la ficha estirada hasta abajo, `#contact-form-slot` en 6–12 con `margin-top: calc(var(--fs) * -0.3)` y `z-index` sobre la palabra; entre 1024 y 1279 px, 1–6 y 7–12. Por debajo de 1024 px, `.side { display: contents }` y `order` para intro → bloque → ficha. La ficha: rejilla de 3 columnas con `gap: 2px` sobre fondo `var(--line)` (los filetes son el hueco), CORREO en `grid-column: 1 / -1`; valores en Anybody 900 `wdth` 64, `white-space: nowrap`, `clamp(17px, 1.5vw, 26px)` (el correo `wdth` 66 y `clamp(22px, 2.2vw, 34px)`); hover y `:focus-visible`: fondo `#151c3f`, `box-shadow: inset 0 0 0 2px var(--acc-line)`, flecha a `--acc-2` movida 3 px, subrayado de 2 px que se dibuja; por debajo de 520 px una columna. Las tres líneas de cobalto como en DROPS (1 px, `--acc`, opacidad 0.5, en `--gutter`, 50 % y `100% − --gutter`). La franja: mono 11 px en mayúsculas, `--ink-label`, la hora en `--ink`, filete `--rule` arriba.

El relleno, con los valores de las Global Constraints:

```css
.contact [data-letter] { transition: color .28s, -webkit-text-stroke-color .28s; transition-delay: calc((var(--n) - 1 - var(--i)) * 60ms); }
.contact:has(form[data-state="sending"]) [data-letter]:nth-child(-n + 5),
.contact:has(form[data-state="sent"]) [data-letter] { color: var(--ink); -webkit-text-stroke-color: var(--ink); }
.contact:has(form[data-state="sending"]) [data-letter] { transition-delay: calc(var(--i) * 140ms); }
.contact:has(form[data-state="sent"]) [data-letter] { transition-delay: calc(var(--i) * 90ms); }
@media (prefers-reduced-motion: reduce) { .contact [data-letter] { transition: none; } }
```

- [ ] **Step 6: Correr los e2e y ver que pasan**

Run: `pnpm exec playwright test e2e/live.spec.ts e2e/page.spec.ts e2e/cursor.spec.ts && pnpm exec playwright test --project=reduced -g "reduced motion"`
Expected: PASS. `cursor.spec.ts` sigue encontrando el `h2` "04 CONTACT" en inglés y ESCRÍBEME en español.

- [ ] **Step 7: Toda la batería**

Run: `pnpm test && pnpm typecheck && pnpm lint`
Expected: PASS, sin errores.

- [ ] **Step 8: Punto de commit** — `feat(contact): stamp the form over the CONTACT word and fill it on send`

---

### Task 4: Revisión en el navegador contra la maqueta

**Files:** ninguno nuevo; los ajustes caen en `Contact.module.css` o `ContactForm.module.css`.

- [ ] **Step 1: Levantar el sitio y la maqueta**

Run: `pnpm dev` (o `pnpm build && pnpm start` en el puerto 3000) y `python3 -m http.server 4330 --directory design/brutalismo`.
Expected: `/es#contact` y `http://localhost:4330/contact-sello.html` abren.

- [ ] **Step 2: Comparar a 1440×900, 1024×768, 768×1024 y 390×844**

Revisar, contra la maqueta: la palabra de borde a borde sin cortarse; el bloque montado sobre la parte baja derecha; la ficha y el bloque con el mismo fondo; la franja al pie; a 768 y 390 el orden intro → bloque → ficha. Con la API levantada (`portfolio-api`), enviar un mensaje y ver el relleno y el sello; con la API apagada, el bloque gris. Con el teclado: el anillo de foco se ve en las casillas (cobalto) y en el botón blanco (tinta). El cursor muestra ESCRÍBEME sobre la palabra y ENVIAR sobre el botón.

- [ ] **Step 3: Ajustar a ojo y volver a correr la batería**

Run: `pnpm test && pnpm exec playwright test`
Expected: PASS.

- [ ] **Step 4: Punto de commit** — `style(contact): tune the Sello section against the mockup`
