# Benchmarks

Run `pnpm benchmark`. Raw observations are committed in [engine.json](../benchmarks/results/engine.json).

Recorded environment: Apple M1 Pro, 10 logical cores, 16 GiB RAM, macOS arm64, Node 25.8.0. Two warmups and seven observations per case. The following are medians; raw data include min/max and quartiles.

| Workload                                                          |                         Baseline |                       Comparison |
| ----------------------------------------------------------------- | -------------------------------: | -------------------------------: |
| 24 independent tasks, 15ms asynchronous delay each                |          concurrency 1: 394.68ms |          concurrency 4: 100.29ms |
| 100 undo entries on a 1,000-node graph, serialized representation | full snapshots: 14,095,390 bytes | reversible patches: 14,983 bytes |
| History construction, same graph and 100 operations               |              snapshots: 185.76ms |                  patches: 8.18ms |

Validation, topological sorting, and critical-path computation together took median 0.39ms / 1.07ms / 2.14ms / 11.73ms at 100 / 500 / 1,000 / 5,000 nodes. Running 500 zero-I/O nodes took median 4.99ms, including snapshots, validation, IDs, and logs.

Execution cases use the same scheduler and task ordering, changing only the concurrency cap. Every retained sample completed successfully, observed the cap, and respected the trigger dependency. These task delays are synthetic; the approximately 3.94× ratio is not a speedup claim for arbitrary workflows.

History representation bytes are JSON serialization sizes, not V8 heap measurements. The timing experiment includes different allocation patterns and is limited to this workload. One-machine measurements do not establish production throughput.

The browser harness is experimental. Comparative React rendering, 100,000 execution-log scrolling, update latency, memory, and Apollo navigation benchmarks have **not** been completed. No 92% render-reduction claim is supported.
