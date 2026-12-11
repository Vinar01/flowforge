# Development

## Local setup

```bash
pnpm install --frozen-lockfile
pnpm dev
```

The web client listens on 5173 and proxies API/WebSocket traffic to 4000. Examples are seeded on first start. `mock://logs`, `mock://metrics`, `mock://incidents`, `mock://deploys`, and `mock://graphql` are in-process fixtures, not external services.

`pnpm build` typechecks and builds the web bundle; `pnpm start` serves the API and `dist/web`. `.env.example` lists configuration, but the Node process does not automatically load `.env`. Export variables in the shell, or use Node's `--env-file` support.

```bash
export DATA_FILE=.data/flowforge.json
pnpm start
```

## Checks

```bash
pnpm db:generate
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm build
pnpm codegen
pnpm storybook
pnpm build-storybook
```

Playwright defaults to installed Chrome. For bundled Chromium:

```bash
pnpm exec playwright install chromium
PLAYWRIGHT_CHANNEL=chromium pnpm test:e2e
```

If both development servers already run, set `E2E_EXTERNAL=1` for the test command. Browser tests modify local workflow drafts and create test workflows; use a disposable DATA_FILE when evaluating them.

## Optional PostgreSQL

Export `DATABASE_URL` using the shape shown in `.env.example`, then run `pnpm db:generate` and `pnpm db:deploy` before starting the API. No running PostgreSQL instance or Docker runtime was available during this publication check; this path is unverified.

## API surface

GraphQL HTTP and subscriptions share `/graphql`. The schema is in `apps/api/src/schema.graphql`; generated operations live in `packages/api-client/src/generated.ts`. Queries cover workflows, versions, executions, node details, paginated logs/history, and statistics. Mutations cover draft CRUD, duplication, publishing/restoration, execution and cancellation. Subscriptions carry execution, node, and log events.

REST handles transport-oriented operations:

| Method | Endpoint                          | Purpose                     |
| ------ | --------------------------------- | --------------------------- |
| GET    | `/api/health`                     | Health and persistence mode |
| POST   | `/api/webhooks/:workflowId`       | Trigger a webhook workflow  |
| GET    | `/api/workflows/:id/export`       | Export workflow JSON        |
| POST   | `/api/workflows/import`           | Validate and import JSON    |
| GET    | `/api/executions/:id/logs/export` | Export NDJSON logs          |

Set API_TOKEN for the optional bearer-token gate and enter it in the editor's connection settings. Idempotency keys deduplicate execution requests in the current process for a limited window; they are not durable across restarts. Cursor pagination uses item IDs and caps pages at 200 items. No multi-user or production deployment is claimed.
