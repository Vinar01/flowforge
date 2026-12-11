# Architecture

FlowForge is one application with a browser client and an API process. There is no required Redis service or separate worker.

```mermaid
flowchart LR
    Editor[React editor / Zustand] -->|typed operations| API[Express / Apollo]
    API --> Engine[DAG scheduler]
    API --> Store[Atomic file store / optional Prisma]
    Engine --> Requests[SSRF-protected HTTP adapter]
    Engine -->|execution events| API
    API -->|GraphQL WebSocket subscription| Editor
```

## Boundaries

- `shared-types`: discriminated node contracts, Zod configuration schemas, and the node registry.
- `graph-utils`: adjacency lists, iterative DFS cycle detection, Kahn topological ordering, reachability, layout, and weighted critical paths. Core traversals take O(V + E) time and space.
- `workflow-engine`: dependency counters and a ready queue; bounded concurrent asynchronous handlers. A completed node decrements its dependents' counters rather than polling the graph.
- `ui`: shared components, including a typed virtualized table and accessible Radix dialog/menu primitives.
- `api-client`: generated GraphQL documents and Apollo normalized-cache policies.

## Execution semantics

An execution snapshots the draft or references an identical published version. Editing the draft cannot mutate that snapshot. A condition activates its true or false edges. A merge waits for all incoming nodes to settle and combines active inputs; all inactive inputs skip the merge. A failed dependency skips descendants. Cancellation aborts active operations and cancels pending work.

Retries use exponential backoff. GET requests may retry; mutating HTTP and GraphQL operations need explicit permission. Handlers receive AbortSignal. Timeout ends scheduler waiting, but cannot roll back an external operation that already occurred. No exactly-once or crash-resumption guarantee is made.

## Persistence and frontend state

Atomic local writes are serialized through a queue. PostgreSQL stores workflow and execution JSON documents through Prisma; this optional adapter needs runtime validation and is not a horizontally scalable persistence design. Restarted in-flight executions become cancelled.

Editor topology, selection, history, execution state, and Apollo server data have separate update paths. Undo stores bounded reversible Immer patches. Continuous drag is committed as one command. Node components are memoized, graph rendering uses viewport culling, and execution updates are coalesced with animation frames while retaining logs. A comparative browser-performance study remains outstanding.

## Security boundary

The default setup is a single-user local development tool. External HTTP requests pin DNS resolution to validated public addresses, block redirects, limit response size, and have timeouts. Configuration uses validated schemas and restricted property paths/comparison operations; there is no eval/Function execution. Sensitive payload keys are redacted in published execution data. Request size/rate and GraphQL field/depth budgets are enforced.

An optional API_TOKEN gate is not a multi-user authorization system. A public service needs TLS, authenticated principals, per-workflow authorization, tenant isolation, stronger query-cost accounting, secret storage, retention policies, and deployment-specific outbound network controls.
