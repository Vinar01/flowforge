# Execution host

The API hosts the scheduler in-process. This directory is reserved for an optional queue consumer; no external worker is necessary or claimed. An in-process host keeps cancellation and subscriptions coherent without Redis. On process restart, interrupted runs are marked CANCELLED, never silently resumed. Horizontal workers would require leases, idempotent handlers and a cross-process event bus.
