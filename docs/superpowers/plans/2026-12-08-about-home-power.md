# About: experiencia en Home Power — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sumar a About un bloque de Home Power con dos fichas (Identidad y accesos, ERP sobre Odoo) cuyas cifras salen de una foto local de mis commits, guardada como contenido.

**Architecture:** Un script local (`scripts/work-stats/`) lee mis commits de los repos de la empresa con el token de `gh` y escribe `content/work-stats.json` con solo cifras. La web lee ese JSON y `content/{es,en}/work.json` en el servidor (`src/content/work.ts`) y los muestra en una ficha que comparte la parte visual con las fichas personales (`StatsBody`). El calendario cambia de vista por días a vista por semanas según el largo del período.

**Tech Stack:** Node 22 (`.mjs`), Next.js 16 (server components), zod 4, vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-about-home-power-design.md`

## Global Constraints

- El repo es público. Ningún archivo, test, mensaje de commit ni salida de terminal lleva nombres de repos, de la organización de GitHub, de clientes o de productos internos, ni el login de la cuenta de la empresa. En los textos se dice "la cuenta de la empresa".
- Los nombres reales solo viven en archivos ignorados: `scripts/work-stats.local.json` y `scripts/work-stats.denylist.local.txt`.
- `content/work-stats.json` lleva solo `generatedAt` y, por frente: `id`, `repos`, `prs`, `commits`, `additions`, `deletions`, `days`, `areas`, `languages`. Nada de shas, mensajes, rutas ni nombres de repos.
- Los `id` de frente son `identity` y `erp`. Las fichas van en el orden de `groups` en `work.json`.
- Los días se cuentan en `America/Bogota`.
- El calendario va por días hasta 26 semanas y por semanas desde ahí. Cada semana va de lunes a domingo y pertenece al mes de su lunes.
- Las fichas de trabajo no son enlaces, no muestran ACTIVO ni "último commit" y llevan "Datos al {fecha}" en el pie.
- No se tocan los archivos con cambios previos sin commitear: `src/content/read.ts`, `src/content/read.test.ts`, `src/app/[lang]/page.tsx`, `src/components/hero/*`, `src/motion/hero/heroTimeline.ts` y `src/lib/xray-highlight*`. Se commitean aparte en la Task 9.
- Los commits no llevan el trailer `Co-Authored-By` (preferencia del usuario).
- `content/work-stats.json` real solo lo genera el usuario (Task 8). No se commitea ningún JSON con cifras inventadas fuera de los fixtures de pruebas.

## Review Focus

1. **Token de otra cuenta o sin permiso.** Si `gh` entrega el token de la cuenta personal, los repos responden 404. El script debe fallar con un mensaje claro y no escribir un JSON en cero. Test en la Task 2.
2. **Commit cerca de la medianoche UTC.** `2026-10-01T03:00:00Z` debe contar el 30 de septiembre (Bogotá), no el 1 de octubre. Test en la Task 1.
3. **Paginación.** Un repo con más de 100 PRs o un PR con más de 100 commits debe contarse completo. Test del parser del header `Link` en la Task 2.
4. **Frente sin detalle de archivos o sin commits.** Si no hay áreas ni lenguajes, la ficha muestra guiones y no se rompe ni divide por cero. Test en la Task 6.
5. **Período cerrado.** Con `end` puesto, el título no dice HOY ni PRESENT, el calendario termina en el último día de ese mes y los días posteriores no aparecen. Tests en las Tasks 4 y 6.

---

## File Structure

- `scripts/work-stats/lib.mjs` — lógica pura: clasificación de archivos, agregación por frente, juntar commits de PRs, parser de `Link`, búsqueda de nombres prohibidos.
- `scripts/work-stats/lib.test.ts` — tests de la lógica pura.
- `scripts/work-stats/main.mjs` — entrada y salida: lee la config local, llama a GitHub, escribe el JSON e imprime el resumen.
- `src/content/schemas.ts` — agrega `workSchema` y `workStatsSchema`.
- `src/content/work.ts` (+ `work.test.ts`) — `getWork(lang)`: lee y cruza los dos JSON.
- `src/content/load.ts` — re-exporta `./work`.
- `src/lib/work-period.ts` (+ test) — rango del período, etiqueta del período, "Datos al", calendario.
- `src/components/live/StatsBody.tsx` — parte visual compartida de la ficha (sale de `ProjectsPanel.tsx`).
- `src/components/sections/Experience.tsx` (+ `.module.css`, `.test.tsx`) — bloque de Home Power y su ficha.
- `src/components/sections/About.tsx` / `About.module.css` — arma los dos bloques.
- `content/{es,en}/work.json`, `e2e/fixtures/content/{es,en}/work.json`, `e2e/fixtures/content/work-stats.json`.
- `src/content/no-company-names.test.ts` — guardia local contra nombres.

---

### Task 1: Lógica pura del script (clasificar y agregar)

**Files:**
- Create: `scripts/work-stats/lib.mjs`, `scripts/work-stats/lib.test.ts`
- Modify: `vitest.config.mts` (proyecto `node`: `include: ["src/**/*.test.ts", "scripts/**/*.test.ts"]`), `.gitignore` (agregar `scripts/*.local.*`)

**Interfaces:**
- Produces:
  - `classifyFile(path: string): "code"|"tests"|"docs"|"styles"|"config"|null`
  - `fileLanguage(path: string): string|null`
  - `bogotaDate(iso: string): string` → `"YYYY-MM-DD"`
  - `aggregateGroup(id: string, input: { repos: number; prs: number; commits: Commit[] }): WorkGroupStats`, donde `Commit = { sha: string; at: string; files: { path: string; additions: number; deletions: number }[] }` y `WorkGroupStats` tiene la forma de la sección 5 del spec.
  - `findDenied(text: string, terms: string[]): string[]` → los términos encontrados (sin distinguir mayúsculas; ignora términos vacíos).

- [ ] **Step 1: Escribir los tests que fallan**

Copiar los casos de `portfolio-api/src/activity/projects/classify.spec.ts` (los de `classifyFile` y `fileLanguage`) y agregar:

```ts
it("counts Odoo views as code", () => {
  expect(classifyFile("addons/x/views/form.xml")).toBe("code");
  expect(fileLanguage("addons/x/views/form.xml")).toBe("xml");
});
it("dates a commit in Bogota", () => {
  expect(bogotaDate("2026-10-01T03:00:00Z")).toBe("2026-09-30");
});
it("aggregates a group", () => {
  const g = aggregateGroup("identity", { repos: 3, prs: 2, commits: [
    { sha: "a", at: "2026-10-01T15:00:00Z", files: [{ path: "src/a.ts", additions: 10, deletions: 2 }, { path: "src/a.spec.ts", additions: 5, deletions: 0 }, { path: "pnpm-lock.yaml", additions: 900, deletions: 900 }] },
    { sha: "b", at: "2026-10-01T16:00:00Z", files: [{ path: "README.md", additions: 3, deletions: 1 }] },
  ] });
  expect(g).toEqual({
    id: "identity", repos: 3, prs: 2, commits: 2, additions: 18, deletions: 3,
    days: [{ date: "2026-10-01", count: 2 }],
    areas: { code: 10, tests: 5, docs: 3, styles: 0, config: 0 },
    languages: [{ ext: "ts", lines: 15 }, { ext: "md", lines: 3 }],
  });
});
it("output has only the allowed keys", () => {
  const g = aggregateGroup("erp", { repos: 1, prs: 0, commits: [] });
  expect(Object.keys(g).sort()).toEqual(["additions","areas","commits","days","deletions","id","languages","prs","repos"]);
  expect(g.days).toEqual([]);
});
it("finds denied terms case-insensitively", () => {
  expect(findDenied("Hello ACME world", ["acme", "", "zeta"])).toEqual(["acme"]);
});
```

- [ ] **Step 2: Correr y ver que fallan** — `pnpm vitest run scripts/work-stats/lib.test.ts` → FAIL (no existe el módulo).

- [ ] **Step 3: Implementar `lib.mjs`.** Copiar `IGNORED`, las reglas y `LANG_ALIASES`/`LANGS` de `portfolio-api/src/activity/projects/classify.ts`, con dos agregados: `xml` en la regla de código y en `LANGS`. `days` va ordenado por fecha y solo con días que tienen commits. `languages` trae hasta 6 extensiones, de mayor a menor. `additions` y `deletions` suman solo archivos con área distinta de `null`. `bogotaDate` usa `Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" })`.

- [ ] **Step 4: Correr y ver que pasan** — mismo comando → PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/work-stats/lib.mjs scripts/work-stats/lib.test.ts vitest.config.mts .gitignore
git commit -m "feat(work-stats): classify and aggregate commits for the work snapshot"
```

### Task 2: Recolectar desde GitHub y el script de entrada

**Files:**
- Modify: `scripts/work-stats/lib.mjs`, `scripts/work-stats/lib.test.ts`
- Create: `scripts/work-stats/main.mjs`
- Modify: `package.json` (`"work-stats": "node scripts/work-stats/main.mjs"`)

**Interfaces:**
- Consumes: `aggregateGroup`, `findDenied` (Task 1).
- Produces:
  - `nextLink(header: string|null): string|null` → la URL `rel="next"` del header `Link`.
  - `collectGroup(gh: (path: string) => Promise<any[]|object>, owner: string, repos: string[], author: string): Promise<{ repos: number; prs: number; commits: Commit[] }>`. `gh` devuelve todas las páginas de un listado ya juntas, o el objeto de un commit.
  - `main.mjs`: escribe `content/work-stats.json` como `{ generatedAt, groups: WorkGroupStats[] }`.

- [ ] **Step 1: Escribir los tests que fallan**

```ts
it("parses the next page", () => {
  expect(nextLink('<https://api.github.com/x?page=2>; rel="next", <https://api.github.com/x?page=5>; rel="last"')).toBe("https://api.github.com/x?page=2");
  expect(nextLink(null)).toBeNull();
});
it("collects authored, non-merge commits once", async () => {
  // fake gh: repo r1 has PR 1 (author me) with commits a (me), m (me, 2 parents), x (other);
  // PR 2 (author me) repeats a and adds b; PR 3 is by someone else.
  const out = await collectGroup(fakeGh, "org", ["r1", "r2"], "me");
  expect(out.prs).toBe(2);
  expect(out.repos).toBe(1);               // r2 has no PRs by me
  expect(out.commits.map((c) => c.sha).sort()).toEqual(["a", "b"]);
  expect(out.commits[0].files.length).toBeGreaterThan(0);
});
it("fails loudly when a repo is not visible", async () => {
  await expect(collectGroup(ghThat404s, "org", ["r1"], "me")).rejects.toThrow(/not visible|404/);
});
```

`fakeGh` responde a `repos/org/r1/pulls?state=all&per_page=100`, `repos/org/r1/pulls/1/commits?per_page=100`, etc. Los commits del PR tienen la forma de la API: `{ sha, author: { login }, parents: [...], commit: { author: { date } } }`. `repos/org/r1/commits/<sha>` devuelve `{ files: [{ filename, additions, deletions }] }`.

- [ ] **Step 2: Correr y ver que fallan** — `pnpm vitest run scripts/work-stats/lib.test.ts` → FAIL.

- [ ] **Step 3: Implementar `nextLink` y `collectGroup`.** Por cada repo: lista los PRs (`state=all`) y filtra `user.login === author`. Por cada PR lista sus commits y se queda con los que tienen `author?.login === author` y `parents.length === 1`, sin repetir sha. Luego pide los archivos de cada commit, de a 4 a la vez. `repos` cuenta los repos con al menos un PR. Un error 401, 403 o 404 de `gh` lanza `Error("repo not visible with this token (404)")`, sin el nombre del repo.

- [ ] **Step 4: Implementar `main.mjs`** (sin tests propios; es solo entrada y salida).
  - Exige `GH_TOKEN`. Si falta, sale con código 1 y un mensaje que dice cómo obtenerlo con `gh auth token -u <cuenta de la empresa>`.
  - Lee `scripts/work-stats.local.json` (`{ author, owner, groups: { identity: string[], erp: string[] } }`). Si no existe, sale con código 1 y muestra el formato con placeholders.
  - El cliente `gh` usa `fetch` a `https://api.github.com/` con `Authorization: Bearer`, sigue `nextLink` para los listados y lanza en cualquier respuesta que no sea ok.
  - Arma los frentes en el orden `identity`, `erp` y aplica `aggregateGroup`.
  - Antes de escribir, corre `findDenied(JSON.stringify(out), terms)`. Los términos son los de `scripts/work-stats.denylist.local.txt` (una línea por término, si existe) más `owner`, `author` y todos los repos. Si encuentra alguno, aborta.
  - Escribe `content/work-stats.json` con indentación de 2 espacios y salto de línea final.
  - Imprime una línea por frente: `identity: 3 repos · 19 PRs · 53 commits`. Ningún nombre de repo aparece en la salida.

- [ ] **Step 5: Correr y ver que pasan** — `pnpm vitest run scripts/work-stats` → PASS. `node scripts/work-stats/main.mjs` sin `GH_TOKEN` → sale con 1 y el mensaje.

- [ ] **Step 6: Commit**

```bash
git add scripts/work-stats package.json
git commit -m "feat(work-stats): local script that snapshots work commits into content"
```

### Task 3: Contenido y lectura en el servidor

**Files:**
- Modify: `src/content/schemas.ts`, `src/content/load.ts` (`export * from "./work";`), `src/content/parity.test.ts` (agregar `"work"` al `it.each`)
- Create: `src/content/work.ts`, `src/content/work.test.ts`, `content/es/work.json`, `content/en/work.json`, `e2e/fixtures/content/{es,en}/work.json`, `e2e/fixtures/content/work-stats.json`, `src/content/__fixtures__/work-mismatch/{es/work.json,work-stats.json}`

**Interfaces:**
- Produces:
  - `workSchema` / `type Work = { company: string; start: string /* YYYY-MM */; end: string|null; summary: string; groups: { id: string; name: string; description: string }[] }`
  - `workStatsSchema` / `type WorkStats = { generatedAt: string; groups: WorkGroupStats[] }`
  - `type WorkView = Omit<Work, "groups"> & { generatedAt: string; groups: (Work["groups"][number] & { stats: WorkGroupStats })[] }`
  - `getWork(lang: Locale): WorkView` en `src/content/work.ts` (con `import "server-only"` vía `load.ts`, como el resto)

- [ ] **Step 1: Escribir los tests que fallan** en `src/content/work.test.ts`, con `CONTENT_DIR` apuntando a `e2e/fixtures/content` y restaurándolo como en `read.test.ts`:

```ts
it("joins text and stats by id, in work.json order", () => {
  const w = getWork("es");
  expect(w.groups.map((g) => g.id)).toEqual(["identity", "erp"]);
  expect(w.groups[0].stats.commits).toBeGreaterThan(0);
  expect(w.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
});
it("fails when an id has no pair", () => {
  process.env.CONTENT_DIR = path.join(__dirname, "__fixtures__/work-mismatch");
  expect(() => getWork("es")).toThrow(/erp/);
});
it("rejects a stats file with extra keys", () => {
  expect(workStatsSchema.safeParse({ generatedAt: "2026-12-08T00:00:00Z", groups: [{ ...validGroup, repo: "x" }] }).success).toBe(false);
});
```

- [ ] **Step 2: Correr y ver que fallan** — `pnpm vitest run src/content/work.test.ts` → FAIL.

- [ ] **Step 3: Implementar.**
  - Los esquemas usan `z.strictObject` en `workStatsSchema` (así una clave extra, como un nombre de repo, falla). `start` y `end` validan `^\d{4}-\d{2}$`.
  - `work.ts` lee `<CONTENT_DIR>/<lang>/work.json` y `<CONTENT_DIR>/work-stats.json`, con el mismo `CONTENT_DIR` en tiempo de llamada que `read.ts`. Duplica el `contentDir()` de una línea en lugar de tocar `read.ts`.
  - Lanza `Error` con la ruta y el `id` sin pareja.
  - Los archivos de contenido llevan los textos del spec (sección 5). En inglés: "Identity and access", "ERP on Odoo" y descripciones equivalentes. El `summary` en español es "Mantengo y amplío backends en NestJS y módulos sobre Odoo: rastreo cada bug hasta su causa, diseño lo que falta y lo entrego probado, por pull request."; en inglés, su traducción.
  - Los fixtures de e2e llevan cifras de ejemplo redondas (por ejemplo 40 y 30 commits) y `generatedAt` `"2026-12-08T15:00:00.000Z"`.

- [ ] **Step 4: Correr y ver que pasan** — `pnpm vitest run src/content` → PASS (incluido el test de paridad).

- [ ] **Step 5: Commit**

```bash
git add src/content/schemas.ts src/content/load.ts src/content/work.ts src/content/work.test.ts src/content/parity.test.ts src/content/__fixtures__/work-mismatch content/es/work.json content/en/work.json e2e/fixtures/content
git commit -m "feat(about): work content and its snapshot schema"
```

### Task 4: Período, fechas y calendario

**Files:**
- Create: `src/lib/work-period.ts`, `src/lib/work-period.test.ts`

**Interfaces:**
- Produces:
  - `type Level = 0|1|2|3|4`; `type Calendar = { mode: "day"|"week"; rows: number; cells: (Level|null)[] }` (en orden columna por columna; `null` es una celda vacía)
  - `periodRange(start: string, end: string|null, generatedAt: string): { from: string; to: string }`. `from` es el primer día de `start`. `to` es el último día de `end`, o la fecha en Bogotá de `generatedAt` si no hay `end`.
  - `periodLabel(start: string, end: string|null, lang: Locale, present: string): string`
  - `asOfLabel(generatedAt: string, lang: Locale): string`
  - `workCalendar(days: { date: string; count: number }[], from: string, to: string): Calendar`
  - `level(count: number, max: number): Level` → `0` si `count === 0`; si no, `min(4, ceil(4 * count / max))`

- [ ] **Step 1: Escribir los tests que fallan**

```ts
expect(periodLabel("2026-07", null, "es", "HOY")).toBe("JUL 2026–HOY");
expect(periodLabel("2026-07", "2028-03", "en", "PRESENT")).toBe("JUL 2026–MAR 2028");
expect(asOfLabel("2026-12-08T15:00:00.000Z", "es")).toBe("8 dic 2026");
expect(asOfLabel("2026-12-08T15:00:00.000Z", "en")).toBe("Dec 8, 2026");
expect(periodRange("2026-07", null, "2026-12-08T03:00:00Z")).toEqual({ from: "2026-07-01", to: "2026-12-07" });
expect(periodRange("2026-07", "2028-03", "2026-12-08T15:00:00Z")).toEqual({ from: "2026-07-01", to: "2028-03-31" });

// por días: 2026-07-01 (miércoles) a 2026-12-07 → 24 columnas alineadas a lunes
const d = workCalendar([{ date: "2026-07-01", count: 4 }, { date: "2026-07-02", count: 1 }], "2026-07-01", "2026-12-07");
expect(d.mode).toBe("day");
expect(d.rows).toBe(7);
expect(d.cells.slice(0, 2)).toEqual([null, null]);   // lunes y martes antes del inicio
expect(d.cells[2]).toBe(4);
expect(d.cells[3]).toBe(1);

// por semanas: 60 semanas
const w = workCalendar([{ date: "2026-07-01", count: 2 }, { date: "2027-08-20", count: 2 }], "2026-07-01", "2027-08-25");
expect(w.mode).toBe("week");
expect(w.cells.length / w.rows).toBe(14);             // jul 2026 … ago 2027
expect(w.cells[0]).toBe(4);                           // la semana del 29-jun cuenta en julio (su lunes es anterior al inicio)
expect(w.cells.filter((c) => c === null).length).toBeGreaterThan(0); // meses de 4 semanas

// días fuera del rango no cuentan
expect(workCalendar([{ date: "2028-04-02", count: 9 }], "2026-07-01", "2028-03-31").cells.every((c) => c === null || c === 0)).toBe(true);
```

- [ ] **Step 2: Correr y ver que fallan** — `pnpm vitest run src/lib/work-period.test.ts` → FAIL.

- [ ] **Step 3: Implementar.**
  - Meses con `Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" })`, en mayúsculas y sin punto.
  - `asOfLabel` usa `{ day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" }`, sin puntos.
  - El modo es `"day"` si el rango, alineado a lunes, ocupa ≤ 26 columnas; si no, `"week"`.
  - En modo semana, cada semana pertenece al mes de `max(lunes, from)`; las filas son el máximo de semanas de un mes y los huecos se rellenan con `null`.
  - En modo día, los días antes de `from` en la primera columna son `null`.
  - Los niveles se calculan con `level` sobre el máximo de las celdas del modo.

- [ ] **Step 4: Correr y ver que pasan** → PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/work-period.ts src/lib/work-period.test.ts
git commit -m "feat(about): work period labels and a calendar that scales with its length"
```

### Task 5: Sacar la parte visual de la ficha a `StatsBody`

**Files:**
- Create: `src/components/live/StatsBody.tsx`
- Modify: `src/components/live/ProjectsPanel.tsx`, `src/components/live/ProjectsPanel.module.css` (`.heat` usa `grid-template-rows: repeat(var(--rows, 7), 1fr)`; `.heat i[data-empty]` con fondo transparente)
- Test: `src/components/live/ProjectsPanel.test.tsx` (sin cambios; tiene que seguir en verde)

**Interfaces:**
- Consumes: `Calendar`, `Level` (Task 4).
- Produces:
  ```ts
  type StatsBodyProps = {
    big: string;                       // "42" o "—"
    label: string;                     // "commits · 16 sem" | "commits · 19 PRs"
    status?: ReactNode;                // ACTIVO / "último commit…"; ausente en trabajo
    additions: number | null; deletions: number | null;
    calendar: Calendar;
    offline?: string;                  // texto de sin conexión, si aplica
    areas: ProjectStats["areas"] | null;
    languages: ProjectStats["languages"];
    foot?: ReactNode;                  // "Datos al …" en trabajo
    p: Dictionary["projects"];
  };
  export function StatsBody(props: StatsBodyProps): JSX.Element  // el <div className={s.body} aria-hidden="true">…</div> de hoy
  ```

- [ ] **Step 1: Mover el marcado de `.body` de `ProjectCard` a `StatsBody`, sin cambiar las clases ni el orden.** `ProjectCard` arma `calendar` como `{ mode: "day", rows: 7, cells: stats?.days.map(d => d.level) ?? Array(112).fill(0) }`. Cada celda se pinta con `HEAT[c]` o, si es `null`, `data-empty`. `--rows` se pasa en el `style` del grid.

- [ ] **Step 2: Correr** `pnpm vitest run src/components/live` → PASS sin tocar los tests existentes.

- [ ] **Step 3: Commit**

```bash
git add src/components/live/StatsBody.tsx src/components/live/ProjectsPanel.tsx src/components/live/ProjectsPanel.module.css
git commit -m "refactor(about): share the card body between live and static cards"
```

### Task 6: Bloque de Home Power en About

**Files:**
- Create: `src/components/sections/Experience.tsx`, `Experience.module.css`, `Experience.test.tsx`
- Modify: `src/components/sections/About.tsx`, `About.module.css`, `src/i18n/dictionaries/es.json`, `en.json`, `e2e/page.spec.ts`

**Interfaces:**
- Consumes: `WorkView`, `getWork` (Task 3); `periodLabel`, `periodRange`, `asOfLabel`, `workCalendar` (Task 4); `StatsBody` (Task 5).
- Produces: `Experience({ work, dict, lang }: { work: WorkView; dict: Dictionary; lang: Locale })`. About lo llama con `getWork(lang)`, sin tocar `page.tsx`.

Diccionario, clave nueva `experience` (es / en):
- `present`: "HOY" / "PRESENT"
- `personal`: "PROYECTOS PERSONALES" / "PERSONAL PROJECTS"
- `private`: "Privado · {n} repos" / "Private · {n} repos"
- `privateOne`: "Privado · 1 repo" / "Private · 1 repo"
- `commits`: "commits · {prs} PRs" / "commits · {prs} PRs"
- `asOf`: "Datos al {date}" / "Data as of {date}"
- `label`: "Trabajo en {company}" / "Work at {company}"
- `summary`: "{commits} commits en {prs} pull requests, en {repos} repositorios privados." / "{commits} commits in {prs} pull requests, across {repos} private repositories."

- [ ] **Step 1: Escribir los tests que fallan** (`Experience.test.tsx`, con un `WorkView` armado en el test y el diccionario `es`):

```tsx
it("renders the block title with the open period", () => {
  render(<Experience work={view()} dict={es} lang="es" />);
  expect(screen.getByRole("heading", { name: /HOME POWER COLOMBIA · JUL 2026–HOY/ })).toBeInTheDocument();
});
it("closes the period when end is set", () => {
  render(<Experience work={view({ end: "2028-03" })} dict={es} lang="es" />);
  expect(screen.queryByText(/HOY/)).toBeNull();
  expect(screen.getByText(/JUL 2026–MAR 2028/)).toBeInTheDocument();
});
it("cards are articles, not links, in content order, without ACTIVO", () => {
  render(<Experience work={view()} dict={es} lang="es" />);
  const cards = screen.getAllByRole("article");
  expect(cards.map((c) => c.getAttribute("data-group"))).toEqual(["identity", "erp"]);
  expect(screen.queryAllByRole("link")).toHaveLength(0);
  expect(screen.queryByText(/activo/i)).toBeNull();
  expect(screen.getByText("Privado · 3 repos")).toBeInTheDocument();
  expect(screen.getByText("Privado · 1 repo")).toBeInTheDocument();
  expect(screen.getAllByText("Datos al 8 dic 2026")).toHaveLength(2);
});
it("a group with no detail shows dashes", () => {
  render(<Experience work={view({ emptyErp: true })} dict={es} lang="es" />);
  // areas all 0, languages [] → no NaN, dashes shown
  expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  expect(document.body.textContent).not.toContain("NaN");
});
```

- [ ] **Step 2: Correr y ver que fallan** — `pnpm vitest run src/components/sections/Experience.test.tsx` → FAIL.

- [ ] **Step 3: Implementar `Experience`.**
  - `<div id="experience" role="group" aria-label={label}>`, con un `h3` `"{COMPANY} · {periodLabel}"` en mayúsculas, el `summary` y una cuadrícula con las clases `.cards` de `ProjectsPanel.module.css`.
  - Cada ficha es un `<article data-group={id}>`. Lleva la tira (nombre y "Privado · N repos") y la descripción debajo del nombre. Luego `StatsBody` con `big = commits`, `label = experience.commits`, `calendar = workCalendar(stats.days, …periodRange(...))` y `foot = asOf`. Cierra con un `<span className={s.sr}>` que tiene `experience.summary`.
  - Sin hover que suba la ficha.

- [ ] **Step 4: Armar About.** Orden: intro, `<Experience work={getWork(lang)} …/>`, `h3` con `experience.personal` y `#projects-slot`. Los `h3` usan el mismo estilo de subtítulo (en `About.module.css`). Los textos van en `es.json` y `en.json`.

- [ ] **Step 5: e2e.** En `e2e/page.spec.ts`, junto al test de `#projects-slot`:

```ts
await expect(page.locator("#about #experience article")).toHaveCount(2);
await expect(page.locator("#about #experience a")).toHaveCount(0);
```

- [ ] **Step 6: Correr** `pnpm vitest run` → PASS (incluido el test de paridad de diccionarios). `pnpm build:fixtures && pnpm e2e e2e/page.spec.ts` → PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/sections/Experience.* src/components/sections/About.tsx src/components/sections/About.module.css src/i18n/dictionaries e2e/page.spec.ts
git commit -m "feat(about): Home Power block with one static card per area"
```

### Task 7: Guardia local contra nombres de la empresa

**Files:**
- Create: `src/content/no-company-names.test.ts`

**Interfaces:**
- Consumes: `findDenied` (Task 1).

- [ ] **Step 1: Escribir el test.**
  - Si `scripts/work-stats.denylist.local.txt` no existe, `describe.skip`.
  - Si existe, recorre los archivos de `content/`, `docs/`, `scripts/` (sin `*.local.*`), `src/` y `e2e/`, y los `.html` de `.next/server/app` si la carpeta existe.
  - Afirma `expect(hits).toEqual([])`, donde `hits` es la lista de `"<ruta>: <término>"`.
  - Para probarlo una vez: crear el archivo local con un término inventado que sí esté en un archivo temporal, ver que falla, borrar el término y ver que pasa.

- [ ] **Step 2: Correr** `pnpm vitest run src/content/no-company-names.test.ts` → SKIP sin el archivo local; PASS con la lista real (Task 8).

- [ ] **Step 3: Commit**

```bash
git add src/content/no-company-names.test.ts
git commit -m "test(about): local guard against company names in the public repo"
```

### Task 8: Primera foto real (la hace el usuario) y verificación completa

**Files:**
- Create (usuario, ignorados): `scripts/work-stats.local.json`, `scripts/work-stats.denylist.local.txt`
- Create: `content/work-stats.json`

- [ ] **Step 1: El agente se detiene y le pide al usuario que cree los dos archivos locales.** El de config va con `author`, `owner` y los repos de cada frente. La denylist lleva la organización, el login, los repos y los nombres de clientes y productos, uno por línea.
- [ ] **Step 2: El usuario corre** `GH_TOKEN=$(gh auth token -u <cuenta de la empresa>) pnpm work-stats`. Esperado: `identity` con al menos 3 repos, 19 PRs y 53 commits, y `erp` con al menos 1 repo, 10 PRs y 38 commits. Si da menos, hay un error en el script: volver a la Task 2.
- [ ] **Step 3: Revisar el JSON:** que solo tenga las claves permitidas y que `pnpm vitest run src/content/no-company-names.test.ts` pase (ya no se salta).
- [ ] **Step 4: Verificación completa:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm build:fixtures && pnpm e2e` → todo en verde. Volver a correr la guardia después del `build`, porque ahí ya revisa el HTML.
- [ ] **Step 5: Mirar About en el navegador** (`pnpm dev`, `/es#about` y `/en#about`): dos fichas, títulos y "Datos al …" correctos y nada que nombre a un cliente.
- [ ] **Step 6: Commit**

```bash
git add content/work-stats.json
git commit -m "content(about): first work snapshot"
```

### Task 9: Revisar y commitear los cambios previos de la radiografía del hero

**Files:** los listados en Global Constraints como cambios previos.

- [ ] **Step 1: Revisar el diff** (`git diff` en esos archivos, más los archivos nuevos `src/lib/xray-highlight*`): que sea coherente y que no tenga restos de depuración. Si algo se ve mal, se le cuenta al usuario antes de commitear.
- [ ] **Step 2: Correr** `pnpm vitest run src/lib/xray-highlight.test.ts src/content/read.test.ts src/components/hero` → PASS.
- [ ] **Step 3: Commit** con un mensaje que describa el cambio según el diff (por ejemplo `feat(hero): highlight the x-ray code`), sin trailer.
