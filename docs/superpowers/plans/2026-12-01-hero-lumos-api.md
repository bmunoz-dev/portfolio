# Hero Lumos — módulo `profile` de la API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Agregar a `portfolio-api` el endpoint `GET /profile/:section?lang=es|en` que alimenta la barra de rutas del hero.

**Architecture:** Módulo de feature `profile` (controller, service, DTOs, contenido) con el mismo patrón que `status`, `contact` y `activity`. El contenido vive en módulos TypeScript dentro del repo (uno por idioma), se valida al construir el servicio y se sirve desde memoria. Sin base de datos ni migración.

**Tech Stack:** NestJS 12, class-validator, @nestjs/swagger, Vitest, supertest. Repo: `/home/bmunoz/personal/portfolio-api`.

**Spec:** `/home/bmunoz/personal/portfolio/docs/superpowers/specs/2026-12-01-hero-lumos-design.md` (sección 8).

## Global Constraints

- Secciones válidas: `whoami | stack | availability | drops`. Idiomas: `es | en`.
- Respuesta `200`: `{ section, lang, headline: [string, string], data: <objeto por sección>, updatedAt }`.
- `400` si `lang` no es válido; `404` si la sección no existe; `429` con el límite global existente (60 / 60 s por IP).
- Cabecera `Cache-Control: public, max-age=300` en las respuestas `200`.
- Rutas en inglés, iguales en los dos idiomas.
- Si el contenido no valida, la app no arranca.
- Errores con la forma de `ErrorResponseDto` (lo hace `AllExceptionsFilter`; no hay que tocarlo).
- Imports con extensión `.js` (el repo es ESM `nodenext`).
- Sin dependencias nuevas.

## Review Focus

- `lang` ausente: responde en `en` (idioma por defecto del sitio), no 400.
- `lang=ES` (mayúsculas) o `lang=es-CO`: es inválido, 400. El frontend siempre manda `es` o `en`.
- Sección con mayúsculas o con barra final (`/profile/WHOAMI`, `/profile/whoami/`): `WHOAMI` es 404; la barra final la resuelve Express igual que hoy en las otras rutas.
- Un titular de más de 14 caracteres por línea rompería el layout del hero: la validación lo rechaza.
- `drops` con lista vacía: el titular lo escribe el contenido; la validación exige al menos un item.

---

### Task 1: Contenido del perfil y su validación

**Files:**
- Create: `src/profile/profile.types.ts`
- Create: `src/profile/content/es.ts`
- Create: `src/profile/content/en.ts`
- Create: `src/profile/content/index.ts`
- Create: `src/profile/content/validate-profile-content.ts`
- Test: `src/profile/content/validate-profile-content.spec.ts`

**Interfaces:**
- Produces:
  - `export const PROFILE_SECTIONS = ['whoami', 'stack', 'availability', 'drops'] as const;` y `type ProfileSection = (typeof PROFILE_SECTIONS)[number]`
  - `export const PROFILE_LANGS = ['es', 'en'] as const;` y `type ProfileLang = (typeof PROFILE_LANGS)[number]`
  - `type SectionContent = { headline: [string, string]; data: Record<string, unknown> }`
  - `type ProfileContent = Record<ProfileSection, SectionContent>`
  - `validateProfileContent(content: unknown, label: string): ProfileContent` (lanza `Error` con todos los problemas, uno por línea, con prefijo `label`)
  - En `content/index.ts`: `export const PROFILE_CONTENT: Record<ProfileLang, ProfileContent>` y `export const PROFILE_UPDATED_AT: string` (fecha ISO que se edita junto con el contenido; valor inicial `'2026-12-01T00:00:00.000Z'`)

- [ ] **Step 1: Write the failing tests** en `validate-profile-content.spec.ts`

```ts
import { PROFILE_CONTENT } from './index.js';
import { validateProfileContent } from './validate-profile-content.js';

const valid = () => structuredClone(PROFILE_CONTENT.es);

describe('validateProfileContent', () => {
  it('accepts the shipped content in both languages', () => {
    expect(() => validateProfileContent(PROFILE_CONTENT.es, 'es')).not.toThrow();
    expect(() => validateProfileContent(PROFILE_CONTENT.en, 'en')).not.toThrow();
  });

  it('rejects a missing section', () => {
    const c = valid() as Record<string, unknown>;
    delete c.stack;
    expect(() => validateProfileContent(c, 'es')).toThrow(/es: stack is missing/);
  });

  it('rejects a headline that is not exactly two non-empty lines', () => {
    const c = valid();
    (c.whoami as { headline: string[] }).headline = ['Solo una'];
    expect(() => validateProfileContent(c, 'es')).toThrow(/whoami\.headline/);
  });

  it('rejects a headline line longer than 14 characters', () => {
    const c = valid();
    c.stack.headline = ['NestJS + TypeScript', 'PostgreSQL.'];
    expect(() => validateProfileContent(c, 'es')).toThrow(/stack\.headline\[0\].*14/);
  });

  it('rejects drops without items', () => {
    const c = valid();
    c.drops.data = { items: [] };
    expect(() => validateProfileContent(c, 'es')).toThrow(/drops\.data\.items/);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/profile/content`
Expected: FAIL, no se encuentran los módulos `./index.js` y `./validate-profile-content.js`.

- [ ] **Step 3: Create the types and content**

Valores exactos del spec. `es.ts`:

| Sección | `headline` | `data` |
|---|---|---|
| `whoami` | `['Bayrol Muñoz', 'Backend.']` | `{ name: 'Bayrol Muñoz', role: 'Desarrollador backend', city: 'Medellín, CO', startsWith: 'los datos', experience: 'Home Power, desde jul 2026' }` |
| `stack` | `['NestJS + TS', 'PostgreSQL.']` | `{ languages: ['TypeScript', 'SQL'], frameworks: ['NestJS', 'Express', 'React'], data: ['PostgreSQL', 'TypeORM', 'Prisma', 'Drizzle'], testing: ['Vitest', 'Playwright'] }` |
| `availability` | `['Medellín', 'Híbrido.']` | `{ available: true, modes: ['presencial', 'híbrido'], city: 'Medellín', contact: '/contact' }` |
| `drops` | `['Nexus Soft', '+2 drops.']` | `{ items: [{ title: 'Nexus Soft', key: 'multiempresa con RLS', metric: '66 specs entregadas' }, { title: 'andERP', key: 'egresos y honorarios' }, { title: 'Portafolio + API', key: 'este sitio', metric: '100 en accesibilidad' }] }` |

`en.ts`: mismos datos traducidos. Titulares: `['Bayrol Muñoz', 'Backend.']`, `['NestJS + TS', 'PostgreSQL.']`, `['Medellín', 'Hybrid.']`, `['Nexus Soft', '+2 drops.']`. Textos de `data` en inglés: role `'Backend developer'`, startsWith `'the data'`, experience `'Home Power, since Jul 2026'`, modes `['on-site', 'hybrid']`, keys `'multi-tenant with RLS'`, `'expenses and fees'`, `'this site'`, metrics `'66 specs delivered'`, `'100 on accessibility'`.

Encabeza `es.ts` y `en.ts` con un comentario: este contenido se repite como respaldo en el frontend (`portfolio/content/<lang>/hero.json` y los JSON de perfil y stack); al editarlo hay que actualizar los dos.

- [ ] **Step 4: Implement `validateProfileContent(content: unknown, label: string): ProfileContent`**

Reglas: las cuatro secciones presentes; `headline` es un array de exactamente 2 strings no vacíos, cada uno de 14 caracteres o menos (contados con `[...s].length`); `data` es un objeto plano; en `drops`, `data.items` es un array no vacío de objetos con `title` y `key` string no vacíos. Junta todos los problemas y lanza un solo `Error` con un mensaje por línea, con el formato `${label}: ${ruta} ${problema}` (por ejemplo `es: stack.headline[0] is longer than 14 characters`, `es: stack is missing`).

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm test src/profile/content`
Expected: PASS (5 tests).

- [ ] **Step 6: Commit**

```bash
git add src/profile
git commit -m "feat(profile): hero content per language with boot-time validation"
```

### Task 2: Endpoint `GET /profile/:section`

**Files:**
- Create: `src/profile/dto/profile-query.dto.ts`
- Create: `src/profile/dto/profile-section.dto.ts`
- Create: `src/profile/profile.service.ts`
- Create: `src/profile/profile.controller.ts`
- Create: `src/profile/profile.module.ts`
- Modify: `src/app.module.ts` (importar `ProfileModule`)
- Modify: `test/openapi.e2e-spec.ts` (la ruta nueva en "documents the … public endpoints")
- Modify: `README.md` (fila en la tabla de endpoints, nodo en el diagrama y una nota sobre el contenido duplicado con el frontend)
- Test: `src/profile/profile.service.spec.ts`
- Test: `test/profile.e2e-spec.ts`

**Interfaces:**
- Consumes: todo lo de la Task 1.
- Produces (lo que consume el frontend):
  - `ProfileQueryDto { lang: ProfileLang }`: `@IsOptional() @IsIn(PROFILE_LANGS)`, con valor por defecto `'en'` en la propiedad.
  - `ProfileSectionDto { section: ProfileSection; lang: ProfileLang; headline: string[]; data: Record<string, unknown>; updatedAt: string }`, documentado con `@ApiProperty` (`section` y `lang` como `enum`, `headline` con `minItems: 2, maxItems: 2`, `data` como `type: 'object', additionalProperties: true`, `updatedAt` con `format: 'date-time'`).
  - `ProfileService.getSection(section: string, lang: ProfileLang): ProfileSectionDto`. Lanza `NotFoundException('Unknown profile section: <section>')` si `section` no está en `PROFILE_SECTIONS`. El constructor llama a `validateProfileContent` para cada idioma, así la app no arranca con contenido inválido.

- [ ] **Step 1: Write the failing service tests** en `profile.service.spec.ts`

```ts
import { NotFoundException } from '@nestjs/common';
import { PROFILE_UPDATED_AT } from './content/index.js';
import { ProfileService } from './profile.service.js';

describe('ProfileService', () => {
  const svc = new ProfileService();

  it('returns the section in the requested language', () => {
    expect(svc.getSection('availability', 'en')).toEqual({
      section: 'availability',
      lang: 'en',
      headline: ['Medellín', 'Hybrid.'],
      data: expect.objectContaining({ available: true }),
      updatedAt: PROFILE_UPDATED_AT,
    });
  });

  it('serves the full name in whoami', () => {
    expect(svc.getSection('whoami', 'es').headline).toEqual(['Bayrol Muñoz', 'Backend.']);
  });

  it('throws NotFound for an unknown or differently cased section', () => {
    expect(() => svc.getSection('secrets', 'es')).toThrow(NotFoundException);
    expect(() => svc.getSection('WHOAMI', 'es')).toThrow(NotFoundException);
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm test src/profile/profile.service.spec.ts`
Expected: FAIL, no se encuentra `./profile.service.js`.

- [ ] **Step 3: Implement the DTOs, `ProfileService`, `ProfileController` and `ProfileModule`; import the module in `AppModule`**

Controller: `@ApiTags('profile') @Controller('profile')`, método `@Get(':section') @Header('Cache-Control', 'public, max-age=300') getSection(@Param('section') section: string, @Query() query: ProfileQueryDto): ProfileSectionDto`. Swagger: `@ApiParam({ name: 'section', enum: PROFILE_SECTIONS })`, `@ApiOkResponse({ type: ProfileSectionDto })`, `@ApiBadRequestResponse`, `@ApiNotFoundResponse` y `@ApiTooManyRequestsResponse` con `type: ErrorResponseDto`. La descripción del 429 copia la de `ActivityController`.

- [ ] **Step 4: Run the service tests to verify they pass**

Run: `pnpm test src/profile`
Expected: PASS.

- [ ] **Step 5: Write the e2e tests** en `test/profile.e2e-spec.ts`

Mismo arranque que `test/status.e2e-spec.ts` (`createApp()` y `app.init()`).

```ts
it('GET /profile/whoami?lang=es returns the contract shape and caches for 5 min', async () => {
  const res = await request(server).get('/profile/whoami?lang=es').expect(200);
  expect(res.headers['cache-control']).toBe('public, max-age=300');
  expect(res.body).toMatchObject({
    section: 'whoami',
    lang: 'es',
    headline: ['Bayrol Muñoz', 'Backend.'],
    data: expect.any(Object),
    updatedAt: expect.any(String),
  });
});

it('defaults to en when lang is missing', async () => {
  const res = await request(server).get('/profile/availability').expect(200);
  expect(res.body.headline).toEqual(['Medellín', 'Hybrid.']);
});

it('answers 400 for an invalid lang', async () => {
  for (const lang of ['fr', 'ES', 'es-CO']) {
    const res = await request(server).get(`/profile/whoami?lang=${lang}`).expect(400);
    expect(res.body).toMatchObject({ statusCode: 400, path: expect.stringContaining('/profile/whoami') });
  }
});

it('answers 404 for an unknown section', async () => {
  const res = await request(server).get('/profile/secrets?lang=es').expect(404);
  expect(res.body).toMatchObject({ statusCode: 404, message: 'Unknown profile section: secrets' });
});
```

En `test/openapi.e2e-spec.ts`, cambia el test a "documents the four public endpoints" y agrega `'/profile/{section}'` al `arrayContaining`; agrega un test que compruebe que `body.paths['/profile/{section}'].get.responses` tiene las claves `200`, `400`, `404` y `429`.

- [ ] **Step 6: Run the e2e suite to verify it passes**

Run: `pnpm db:up && pnpm test:e2e`
Expected: PASS en todos los archivos, incluido `profile.e2e-spec.ts`.

- [ ] **Step 7: Update the README and run lint and build**

README: fila `| GET | /profile/:section | Datos del hero por sección (whoami, stack, availability, drops) e idioma (lang=es|en). | 200, 400, 404, 429 |`, el nodo `FE --> PROFILE[profile module]` en el diagrama y una línea en "Design decisions" sobre el contenido duplicado con el frontend.

Run: `pnpm lint && pnpm build`
Expected: sin errores.

- [ ] **Step 8: Commit**

```bash
git add src/profile src/app.module.ts test/profile.e2e-spec.ts test/openapi.e2e-spec.ts README.md
git commit -m "feat(profile): GET /profile/:section for the portfolio hero"
```
