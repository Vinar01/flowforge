import { createApp } from "./app";
const instance = await createApp();
const port = Number(process.env.PORT ?? 4000);
instance.server.listen(port, process.env.HOST ?? "127.0.0.1", () =>
  console.log(
    `FlowForge API ready at http://${process.env.HOST ?? "127.0.0.1"}:${port}/graphql`,
  ),
);
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => {
    void instance.close().then(() => process.exit(0));
  });
