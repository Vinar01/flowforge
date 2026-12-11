# FlowForge

A visual workflow editor and DAG execution engine built with React, TypeScript, GraphQL, and REST. Create a graph, configure its nodes, and inspect a live execution from the canvas, logs, and timeline.

![Running incident workflow](docs/screenshots/execution.png)

## Features

- Eleven typed node kinds, drag-and-drop connections, cycle rejection, configuration, and automatic layout.
- Dependency-aware parallel scheduling with concurrency limits, branching, retries, timeouts, and cancellation.
- WebSocket execution updates, per-node inputs/outputs, virtualized logs, history, and analytics.
- Autosave, reversible-patch undo/redo, JSON import/export, immutable versions, and draft restoration.
- Eighteen reusable UI components with keyboard interactions, themes, and Storybook stories.

## Run locally

Node.js 24+ and pnpm 10.24 are recommended. Node 25.8 was used for verification.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:5173. The API runs at http://127.0.0.1:4000. Five deterministic example workflows use local fixtures and need no API keys. Drafts and runs persist in `.data/`, which is excluded from Git.

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e          # Chrome required; see docs/development.md
pnpm storybook
pnpm benchmark
```

## Architecture

`apps/web` contains the editor; `apps/api` exposes GraphQL, WebSocket subscriptions, and focused REST endpoints. Standalone packages contain graph algorithms, the scheduler, shared contracts, generated API operations, and the UI library.

Local development uses atomic file persistence. A Prisma/PostgreSQL adapter and migrations are included but have not been verified against a running database. Execution runs in the API process; interrupted runs are cancelled on restart, not resumed.

## Measured results

On an Apple M1 Pro, two warmups and seven measured runs: 24 independent 15ms tasks completed in **394.68ms sequential median** versus **100.29ms at concurrency four**. This is a synthetic I/O benchmark, not a general production speedup. [Raw results and methodology](docs/benchmarks.md).

## Status

**Functional local prototype; the original production scope is incomplete.** The unit/integration/component suite has 86 passing tests and seven passing Playwright scenarios. Outstanding work includes broader accessibility/browser coverage, PostgreSQL runtime checks, rendering/log/cache benchmarks, durable workers, and production authentication. No public application deployment is claimed.

[Development and API](docs/development.md) · [Architecture](docs/architecture.md) · [Remaining work](docs/status.md) · [MIT license](LICENSE)
