# Portfolio API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the portfolio's own public backend (status, contact, GitHub activity) as a small, presentable NestJS service.

**Architecture:** NestJS feature modules (`status`, `contact`, `activity`) over PostgreSQL via TypeORM. External services (Resend email, GitHub GraphQL) sit behind injection tokens, so tests swap them for fakes. `/status` aggregates health indicators that other modules register. OpenAPI is generated from code.

**Tech Stack:** Node 22, pnpm, NestJS 11 + TypeScript (strict), TypeORM + pg, class-validator/class-transformer, @nestjs/config, @nestjs/swagger, @nestjs/throttler, helmet, Resend, Jest + supertest, Docker, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-27-portfolio-design.md` (sections 9 and 10)

**Repository:** new git repo at `/home/bmunoz/personal/portfolio-api` (separate from the frontend, per spec).

## Global Constraints

- Feature-module layout exactly as in spec §9: `src/<feature>/{dto/,entities/,<feature>.controller.ts,<feature>.service.ts,<feature>.module.ts,<feature>.service.spec.ts}`, generic pieces in `src/common/`, env config in `src/config/`.
- Unit tests next to the services (`*.service.spec.ts`). E2E tests in `test/*.e2e-spec.ts` with supertest against a real Postgres (docker compose).
- Global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- Every error response has the shape `{ statusCode: number, error: string, message: string | string[], path: string, timestamp: string }`.
- OpenAPI served at `/docs` (UI) and `/docs-json` (spec).
- The API is public and has no auth. CORS is allowed only for the origins in `CORS_ORIGIN` (comma-separated).
- Never log email bodies or the full IP address.
- Commits use Conventional Commits.

## API Contract (the frontend plan relies on this verbatim)

```ts
// GET /status → 200 (always 200 while the process is up)
type SystemStatus = {
  status: 'ONLINE' | 'DEGRADED';            // DEGRADED if any dependency is not 'up'
  version: string;                           // APP_VERSION env, falls back to package.json version
  uptimeSeconds: number;                     // integer
  timestamp: string;                         // ISO 8601
  dependencies: {
    database: { status: 'up' | 'down'; latencyMs: number | null };
    github:   { status: 'up' | 'down' | 'unknown'; lastSyncAt: string | null };
  };
};

// POST /contact  body: { name: string; email: string; message: string; website?: string }
//   202 → { received: true }
//   400 → validation error shape (message: string[])
//   429 → rate limited (3 requests / 600 s per IP)
//   503 → database unavailable

// GET /activity → 200
type Activity = {
  username: string;
  totalContributions: number;                // sum of days[].count
  days: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[]; // exactly 112 days, oldest first, ending today (UTC)
  fetchedAt: string;                         // ISO 8601 of the GitHub fetch that produced it
  stale: boolean;                            // true if older than 6 h and refresh failed
};
//   503 → no snapshot stored and GitHub fetch failed
```

Level rule: `count 0 → 0`, `1–2 → 1`, `3–5 → 2`, `6–9 → 3`, `≥10 → 4`.
GitHub health: `unknown` before the first sync attempt, `up` if the last attempt succeeded, `down` if it failed.

## Review Focus

- Contact form submitted with the honeypot `website` filled → respond `202 { received: true }` but store nothing and send nothing (test in Task 4).
- Resend is down while the DB is up → message is stored, response is still 202, error logged without the body (test in Task 4).
- GitHub API fails after a snapshot exists → serve the old snapshot with `stale: true`, never 5xx (test in Task 5).
- Postgres down → `/status` still answers 200 with `DEGRADED` and `database.status: 'down'` within ~2 s (DB check timeout 1500 ms), it does not hang (test in Task 3).
- A spammer hammering `/contact` → the 4th request within 600 s from the same IP gets 429 (test in Task 4).

---

### Task 1: Scaffold, config and common error handling

**Files:**
- Create: project via `pnpm dlx @nestjs/cli new portfolio-api --package-manager pnpm --strict` (in `/home/bmunoz/personal`)
- Create: `src/config/env.validation.ts`, `src/config/configuration.ts`
- Create: `src/common/filters/all-exceptions.filter.ts`
- Create: `docker-compose.yml`, `.env.example`, `.env.test`
- Modify: `src/main.ts`, `src/app.module.ts`, `test/jest-e2e.json`
- Delete: the generated `app.controller.ts`, `app.service.ts`, `app.controller.spec.ts`, `test/app.e2e-spec.ts`
- Test: `src/config/env.validation.spec.ts`, `test/errors.e2e-spec.ts`

**Interfaces:**
- Produces: `validateEnv(raw: Record<string, unknown>): Env`; `Env` = `{ NODE_ENV: 'development'|'test'|'production'; PORT: number (default 3001); DATABASE_URL: string; CORS_ORIGIN: string; RESEND_API_KEY: string; CONTACT_TO_EMAIL: string; CONTACT_FROM_EMAIL: string; GITHUB_USERNAME: string; GITHUB_TOKEN: string; APP_VERSION?: string }`.
- Produces: `AllExceptionsFilter` (global) emitting the error shape from Global Constraints.
- Produces: `createApp(): Promise<INestApplication>` in `src/bootstrap.ts`. It applies the filter, the ValidationPipe, helmet and CORS, and is used by both `main.ts` and every E2E test.

- [ ] **Step 1: Scaffold and add deps**

Run: `pnpm add @nestjs/config class-validator class-transformer helmet` and `pnpm add -D @types/supertest`. Add `.superpowers/` and `.env` to `.gitignore`. `docker-compose.yml` defines `postgres:17` with service `db`, port `5433:5432`, user/password `portfolio`, and two databases `portfolio` and `portfolio_test` (init script in `docker/init.sql`).

- [ ] **Step 2: Write the failing tests**

```ts
// src/config/env.validation.spec.ts
const base = { DATABASE_URL: 'postgres://x', CORS_ORIGIN: 'http://localhost:3000', RESEND_API_KEY: 'k',
  CONTACT_TO_EMAIL: 'to@example.com', CONTACT_FROM_EMAIL: 'from@example.com', GITHUB_USERNAME: 'u', GITHUB_TOKEN: 't' };
it('applies PORT default 3001', () => expect(validateEnv(base).PORT).toBe(3001));
it('throws when DATABASE_URL is missing', () => { const { DATABASE_URL, ...rest } = base; expect(() => validateEnv(rest)).toThrow(/DATABASE_URL/); });
it('rejects a non-email CONTACT_TO_EMAIL', () => expect(() => validateEnv({ ...base, CONTACT_TO_EMAIL: 'nope' })).toThrow());

// test/errors.e2e-spec.ts
it('unknown route returns the error shape', async () => {
  const res = await request(app.getHttpServer()).get('/nope').expect(404);
  expect(res.body).toEqual({ statusCode: 404, error: 'Not Found', message: expect.any(String), path: '/nope', timestamp: expect.any(String) });
});
```

- [ ] **Step 3: Run and verify they fail**

Run: `pnpm test env.validation && pnpm test:e2e`
Expected: FAIL (`validateEnv` / `createApp` not defined)

- [ ] **Step 4: Implement `validateEnv`, `AllExceptionsFilter`, `createApp`**

`validateEnv` uses `plainToInstance` + `validateSync` on a class with decorators and throws an `Error` listing the invalid keys. Wire it with `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv, envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' })`. The filter maps `HttpException` to its status and anything else to 500 with message `'Internal server error'`. `jest-e2e.json` sets `setupFiles` to load `NODE_ENV=test`.

- [ ] **Step 5: Run and verify they pass**

Run: `pnpm test && pnpm test:e2e`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git init && git add -A && git commit -m "chore: scaffold NestJS API with env validation and error filter"
```

---

### Task 2: Database wiring and the database health indicator

**Files:**
- Create: `src/database/database.module.ts`, `src/database/data-source.ts`, `src/database/migrations/` (empty dir with `.gitkeep`)
- Create: `src/common/health/health-indicator.ts`, `src/database/database.health.ts`
- Modify: `src/app.module.ts`, `package.json` (scripts)
- Test: `src/database/database.health.spec.ts`

**Interfaces:**
- Produces: `HEALTH_INDICATORS` injection token (multi-provider array) and
  ```ts
  interface HealthIndicator { name: 'database' | 'github'; check(): Promise<DependencyHealth> }
  type DependencyHealth = { status: 'up' | 'down' | 'unknown'; latencyMs?: number | null; lastSyncAt?: string | null };
  ```
- Produces: `DatabaseHealth implements HealthIndicator` (name `'database'`): runs `SELECT 1` with a 1500 ms timeout and returns `{ status, latencyMs }` (`latencyMs: null` when down).
- Produces: scripts `migration:generate`, `migration:run`, `migration:revert` using `src/database/data-source.ts`.
- TypeORM config: `autoLoadEntities: true`, `synchronize: false`, `migrationsRun: true`, `url: DATABASE_URL`.

- [ ] **Step 1: Write the failing test**

```ts
it('reports up with latency when the query succeeds', async () => {
  const health = new DatabaseHealth({ query: jest.fn().mockResolvedValue([{ '?column?': 1 }]) } as any);
  await expect(health.check()).resolves.toEqual({ status: 'up', latencyMs: expect.any(Number) });
});
it('reports down within the timeout when the query hangs', async () => {
  jest.useFakeTimers();
  const health = new DatabaseHealth({ query: () => new Promise(() => {}) } as any);
  const p = health.check(); jest.advanceTimersByTime(1500);
  await expect(p).resolves.toEqual({ status: 'down', latencyMs: null });
});
```

- [ ] **Step 2: Run and verify it fails** — Run: `pnpm test database.health` · Expected: FAIL
- [ ] **Step 3: Implement `DatabaseHealth` and `DatabaseModule`** (`pnpm add @nestjs/typeorm typeorm pg`). `DatabaseModule` provides and exports `DatabaseHealth`. Indicators are collected explicitly: `StatusModule.forRoot([DatabaseHealth])` (Task 3) builds the `HEALTH_INDICATORS` provider from the given classes, and each feature module exports its own indicator.
- [ ] **Step 4: Run and verify it passes** — Run: `pnpm test database.health` · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(database): wire TypeORM and database health indicator"`

---

### Task 3: Status module

**Files:**
- Create: `src/status/status.module.ts`, `src/status/status.controller.ts`, `src/status/status.service.ts`, `src/status/dto/system-status.dto.ts`
- Test: `src/status/status.service.spec.ts`, `test/status.e2e-spec.ts`

**Interfaces:**
- Consumes: `HealthIndicator`, `DatabaseHealth` (Task 2).
- Produces: `StatusModule.forRoot(indicators: Type<HealthIndicator>[])`, `StatusService.getStatus(): Promise<SystemStatus>` (contract above), `GET /status`. `SystemStatusDto` carries `@ApiProperty` metadata matching the contract.

- [ ] **Step 1: Write the failing tests**

```ts
// unit
it('is ONLINE when all dependencies are up', async () => {
  const svc = makeService([fake('database', { status: 'up', latencyMs: 3 }), fake('github', { status: 'up', lastSyncAt: '2026-11-27T00:00:00.000Z' })]);
  expect((await svc.getStatus()).status).toBe('ONLINE');
});
it('is DEGRADED when any dependency is down or unknown', async () => {
  const svc = makeService([fake('database', { status: 'up', latencyMs: 3 }), fake('github', { status: 'unknown', lastSyncAt: null })]);
  expect((await svc.getStatus()).status).toBe('DEGRADED');
});
it('fills github as unknown when no github indicator is registered', async () => {
  const s = await makeService([fake('database', { status: 'up', latencyMs: 3 })]).getStatus();
  expect(s.dependencies.github).toEqual({ status: 'unknown', lastSyncAt: null });
});

// e2e (real DB)
it('GET /status returns the contract shape', async () => {
  const res = await request(app.getHttpServer()).get('/status').expect(200);
  expect(res.body).toMatchObject({ status: expect.stringMatching(/ONLINE|DEGRADED/), version: expect.any(String),
    uptimeSeconds: expect.any(Number), dependencies: { database: { status: 'up' } } });
});
it('GET /status answers DEGRADED within 2 s when the database is down', async () => {
  // override DatabaseHealth's DataSource with one whose query never resolves
  const res = await request(appWithHangingDb.getHttpServer()).get('/status').timeout(2000).expect(200);
  expect(res.body.dependencies.database).toEqual({ status: 'down', latencyMs: null });
  expect(res.body.status).toBe('DEGRADED');
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test status && pnpm test:e2e status` · Expected: FAIL
- [ ] **Step 3: Implement `StatusService.getStatus()`** (run all checks with `Promise.all`; `uptimeSeconds = Math.floor(process.uptime())`; version from `APP_VERSION` or `package.json`)
- [ ] **Step 4: Run and verify they pass** — same command · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(status): add GET /status aggregating dependency health"`

---

### Task 4: Contact module

**Files:**
- Create: `src/contact/{contact.module.ts,contact.controller.ts,contact.service.ts}`, `src/contact/dto/create-contact.dto.ts`, `src/contact/entities/contact-message.entity.ts`
- Create: `src/contact/mailer/mailer.port.ts`, `src/contact/mailer/resend.mailer.ts`
- Create: migration `src/database/migrations/<ts>-CreateContactMessages.ts` (via `pnpm migration:generate`)
- Modify: `src/app.module.ts` (ThrottlerModule)
- Test: `src/contact/contact.service.spec.ts`, `test/contact.e2e-spec.ts`

**Interfaces:**
- Produces: `MAILER` token, `interface Mailer { sendContactNotification(msg: { name: string; email: string; message: string }): Promise<void> }`, `ResendMailer implements Mailer` (from `CONTACT_FROM_EMAIL` to `CONTACT_TO_EMAIL`, reply-to = sender, subject `Portfolio · ${name}`).
- Produces: `ContactMessage` entity, table `contact_messages`: `id uuid pk`, `name varchar(100)`, `email varchar(254)`, `message text`, `ip_hash char(64) null` (sha256 of IP + `DATABASE_URL` as salt), `created_at timestamptz default now()`.
- Produces: `CreateContactDto`: `name` string 2–100 (trimmed), `email` `@IsEmail()` ≤254, `message` string 10–2000 (trimmed), `website` optional string (honeypot).
- Produces: `ContactService.submit(dto: CreateContactDto, ip: string): Promise<void>`; `POST /contact` → `@HttpCode(202)` `{ received: true }`, `@Throttle({ default: { limit: 3, ttl: 600_000 } })`. The global ThrottlerModule default is 60 / 60 000 ms.

- [ ] **Step 1: Write the failing tests**

```ts
// unit
it('stores the message and notifies by email', async () => {
  await svc.submit({ name: 'Ada', email: 'ada@example.com', message: 'Hola, me interesa tu perfil' }, '1.2.3.4');
  expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ada', ipHash: expect.stringMatching(/^[a-f0-9]{64}$/) }));
  expect(mailer.sendContactNotification).toHaveBeenCalledTimes(1);
});
it('silently drops honeypot submissions', async () => {
  await svc.submit({ name: 'Bot', email: 'b@example.com', message: 'buy cheap stuff now', website: 'http://spam' }, '1.2.3.4');
  expect(repo.save).not.toHaveBeenCalled(); expect(mailer.sendContactNotification).not.toHaveBeenCalled();
});
it('still resolves when the mailer fails, and logs without the message body', async () => {
  mailer.sendContactNotification.mockRejectedValue(new Error('resend down'));
  await expect(svc.submit(valid, '1.2.3.4')).resolves.toBeUndefined();
  expect(logger.error).toHaveBeenCalledWith(expect.not.stringContaining(valid.message));
});
it('throws ServiceUnavailableException when the repository fails', async () => {
  repo.save.mockRejectedValue(new Error('db down'));
  await expect(svc.submit(valid, '1.2.3.4')).rejects.toBeInstanceOf(ServiceUnavailableException);
});

// e2e (MAILER overridden with a fake)
it('202 and persists a valid message', async () => {
  await request(server).post('/contact').send(valid).expect(202, { received: true });
  expect(await repo.count()).toBe(1);
});
it('400 with field messages on invalid input', async () => {
  const res = await request(server).post('/contact').send({ name: 'A', email: 'x', message: 'short' }).expect(400);
  expect(res.body.message).toEqual(expect.arrayContaining([expect.stringMatching(/name/), expect.stringMatching(/email/), expect.stringMatching(/message/)]));
});
it('429 on the 4th request within the window', async () => {
  for (let i = 0; i < 3; i++) await request(server).post('/contact').send(valid).expect(202);
  await request(server).post('/contact').send(valid).expect(429);
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test contact && pnpm test:e2e contact` · Expected: FAIL
- [ ] **Step 3: Implement entity, DTO, mailer port + Resend adapter, service, controller; generate the migration** (`pnpm add resend @nestjs/throttler`; `pnpm migration:generate src/database/migrations/CreateContactMessages`)
- [ ] **Step 4: Run and verify they pass** — same command · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(contact): add POST /contact with honeypot, rate limit and email notification"`

---

### Task 5: Activity module and GitHub health

**Files:**
- Create: `src/activity/{activity.module.ts,activity.controller.ts,activity.service.ts}`, `src/activity/entities/activity-snapshot.entity.ts`, `src/activity/dto/activity.dto.ts`
- Create: `src/activity/github/github-client.port.ts`, `src/activity/github/github-graphql.client.ts`, `src/activity/github/github.health.ts`, `src/activity/contribution-level.ts`
- Create: migration `<ts>-CreateActivitySnapshots.ts`
- Modify: `src/app.module.ts` (register `GithubHealth` in `StatusModule.forRoot`)
- Test: `src/activity/activity.service.spec.ts`, `src/activity/contribution-level.spec.ts`, `test/activity.e2e-spec.ts`

**Interfaces:**
- Produces: `GITHUB_CLIENT` token, `interface GithubClient { fetchContributionDays(username: string, from: Date, to: Date): Promise<{ date: string; count: number }[]> }`. `GithubGraphqlClient` calls `POST https://api.github.com/graphql` with `user(login){ contributionsCollection(from,to){ contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } } }`, using `Authorization: bearer ${GITHUB_TOKEN}` and an 8 s timeout.
- Produces: `contributionLevel(count: number): 0|1|2|3|4` (rule in API Contract).
- Produces: `ActivitySnapshot` entity, table `activity_snapshots`: `id varchar(32) pk` (always `'github'`), `payload jsonb` (the `days` array), `fetched_at timestamptz`.
- Produces: `ActivityService.getActivity(now = new Date()): Promise<Activity>` (contract above): if the snapshot is younger than 6 h, return it. Otherwise fetch 112 days ending `now` (UTC), upsert and return it. If the fetch fails, return the old snapshot with `stale: true`, or throw `ServiceUnavailableException` if there is none. Concurrent refreshes share one in-flight promise.
- Produces: `GithubHealth implements HealthIndicator` (name `'github'`), backed by `ActivityService.lastSync: { ok: boolean; at: string } | null`.

- [ ] **Step 1: Write the failing tests**

```ts
// contribution-level.spec.ts
it.each([[0,0],[1,1],[2,1],[3,2],[5,2],[6,3],[9,3],[10,4],[42,4]])('count %i → level %i', (c, l) => expect(contributionLevel(c)).toBe(l));

// activity.service.spec.ts
it('serves a fresh snapshot without calling GitHub', async () => { seed(snapshot({ ageHours: 1 })); await svc.getActivity(NOW); expect(github.fetchContributionDays).not.toHaveBeenCalled(); });
it('refreshes a stale snapshot and returns 112 days with levels', async () => {
  seed(snapshot({ ageHours: 7 })); github.fetchContributionDays.mockResolvedValue(days112());
  const a = await svc.getActivity(NOW);
  expect(a.days).toHaveLength(112); expect(a.days[0].date < a.days[111].date).toBe(true); expect(a.stale).toBe(false);
  expect(a.totalContributions).toBe(a.days.reduce((s, d) => s + d.count, 0));
});
it('returns the old snapshot with stale:true when GitHub fails', async () => {
  seed(snapshot({ ageHours: 7 })); github.fetchContributionDays.mockRejectedValue(new Error('rate limited'));
  await expect(svc.getActivity(NOW)).resolves.toMatchObject({ stale: true });
});
it('throws ServiceUnavailable when there is no snapshot and GitHub fails', async () => {
  github.fetchContributionDays.mockRejectedValue(new Error('down'));
  await expect(svc.getActivity(NOW)).rejects.toBeInstanceOf(ServiceUnavailableException);
});
it('shares one in-flight refresh between concurrent calls', async () => {
  await Promise.all([svc.getActivity(NOW), svc.getActivity(NOW)]); expect(github.fetchContributionDays).toHaveBeenCalledTimes(1);
});

// e2e (GITHUB_CLIENT overridden with a fake)
it('GET /activity returns the contract and /status reports github up', async () => {
  await request(server).get('/activity').expect(200);
  const s = await request(server).get('/status').expect(200);
  expect(s.body.dependencies.github).toEqual({ status: 'up', lastSyncAt: expect.any(String) });
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test activity contribution-level && pnpm test:e2e activity` · Expected: FAIL
- [ ] **Step 3: Implement level fn, client port + GraphQL client, entity, migration, service, controller, `GithubHealth`**
- [ ] **Step 4: Run and verify they pass** — same command · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(activity): add GET /activity with 6h snapshot cache and github health"`

---

### Task 6: OpenAPI, CORS and security headers

**Files:**
- Modify: `src/bootstrap.ts`, the three controllers and DTOs (`@ApiTags`, `@ApiOkResponse`, `@ApiAcceptedResponse`, `@ApiTooManyRequestsResponse`, `@ApiServiceUnavailableResponse`)
- Test: `test/openapi.e2e-spec.ts`

**Interfaces:**
- Produces: `/docs` (Swagger UI) and `/docs-json`, with title `Portfolio API`, version = app version and description `Public API behind the portfolio. Source: <repo url>`.

- [ ] **Step 1: Write the failing test**

```ts
it('documents the three public endpoints', async () => {
  const { body } = await request(server).get('/docs-json').expect(200);
  expect(Object.keys(body.paths)).toEqual(expect.arrayContaining(['/status', '/contact', '/activity']));
  expect(body.paths['/contact'].post.responses).toHaveProperty('429');
});
it('allows CORS only for configured origins', async () => {
  const ok = await request(server).get('/status').set('Origin', 'http://localhost:3000');
  expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  const bad = await request(server).get('/status').set('Origin', 'https://evil.example');
  expect(bad.headers['access-control-allow-origin']).toBeUndefined();
});
```

- [ ] **Step 2: Run and verify it fails** — Run: `pnpm test:e2e openapi` · Expected: FAIL
- [ ] **Step 3: Implement** (`pnpm add @nestjs/swagger`; `SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'docs-json' })`)
- [ ] **Step 4: Run and verify it passes** — Run: `pnpm test:e2e` (full suite) · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(docs): publish OpenAPI at /docs and restrict CORS"`

---

### Task 7: Container, CI and README

**Files:**
- Create: `Dockerfile` (multi-stage, `node:22-alpine`, `pnpm install --frozen-lockfile`, `pnpm build`, runs `node dist/main.js` as non-root, honours `PORT`)
- Create: `.github/workflows/ci.yml` (on push/PR: pnpm install → `pnpm lint` → `pnpm test` → `pnpm test:e2e` with a `postgres:17` service)
- Create: `README.md` (what it is, endpoints table linking `/docs`, architecture diagram in Mermaid, local setup, env vars, deploy notes)

- [ ] **Step 1: Verify the image builds and serves** — Run: `docker build -t portfolio-api . && docker run --rm -p 3001:3001 --env-file .env --network host portfolio-api` then `curl -s localhost:3001/status` · Expected: JSON with `"status"`
- [ ] **Step 2: Verify the CI workflow locally passes its commands** — Run: `pnpm lint && pnpm test && pnpm test:e2e` · Expected: all PASS
- [ ] **Step 3: Commit** — `git add -A && git commit -m "chore: add Dockerfile, CI workflow and README"`
- [ ] **Step 4 (author, manual): Deploy.** Push to GitHub, create a Neon Postgres database, deploy the container to a scale-to-zero host (Cloud Run or Fly.io) with the env vars, and set `CORS_ORIGIN` to the frontend URL. These need the author's accounts; the executor stops here and reports.
