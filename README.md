# FlowForge

A visual workflow orchestration platform built with React, TypeScript, GraphQL, and REST. Compose a DAG, configure its nodes, and monitor execution from the editor.

## Features

- Typed node registry for triggers, API requests, transformations, branching, aggregation, and output.
- Dependency resolution, cycle detection, parallel scheduling, concurrency limits, retries, timeouts, and cancellation.
- Live WebSocket updates, node inspection, execution timelines, searchable logs, and history.
- Autosave, patch-based undo/redo, JSON import/export, workflow versions, and draft restoration.
- Reusable UI components with keyboard interactions, themes, and Storybook documentation.

## Stack

React, TypeScript, Vite, React Flow, Zustand, Apollo Client/Server, Express, Prisma, Vitest, and Playwright. Local development uses atomic file persistence; the optional PostgreSQL adapter is documented separately.

## Run locally

Requires Node.js 24+ and pnpm 10.24.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:5173. The API runs at http://127.0.0.1:4000. Included example workflows use local fixtures and need no API keys. Runtime data are excluded from Git.

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm storybook
```

## Documentation

[Architecture](docs/architecture.md) · [Development and API](docs/development.md) · [Development status](docs/status.md) · [MIT license](LICENSE)
