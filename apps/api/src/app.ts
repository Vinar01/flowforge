import express from "express";
import { rateLimit } from "express-rate-limit";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import {
  GraphQLScalarType,
  GraphQLError,
  Kind,
  visit,
  type ValidationRule,
} from "graphql";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { useServer } from "graphql-ws/use/ws";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { timingSafeEqual } from "node:crypto";
import { Service } from "./service";
import { Store } from "./store";
export const typeDefs = readFileSync(
  new URL("./schema.graphql", import.meta.url),
  "utf8",
);
export function page<T extends { id: string }>(
  items: T[],
  first = 30,
  after?: string,
) {
  const size = Math.max(1, Math.min(200, first));
  const start = after ? items.findIndex((i) => i.id === after) + 1 : 0;
  const nodes = items.slice(start, start + size);
  return {
    nodes,
    pageInfo: {
      endCursor: nodes.at(-1)?.id ?? null,
      hasNextPage: start + size < items.length,
    },
  };
}
const complexityRule: ValidationRule = (context) => {
  let fields = 0,
    depth = 0;
  return {
    Field: {
      enter() {
        fields++;
        depth++;
        if (fields > 250 || depth > 12)
          context.reportError(
            new GraphQLError("Query complexity limit exceeded"),
          );
      },
      leave() {
        depth--;
      },
    },
  };
};
const jsonScalar = new GraphQLScalarType({
  name: "JSON",
  serialize: (value) => value,
  parseValue: (value) => value,
  parseLiteral: (ast) => {
    function parse(n: typeof ast): unknown {
      switch (n.kind) {
        case Kind.NULL:
          return null;
        case Kind.STRING:
        case Kind.BOOLEAN:
          return n.value;
        case Kind.INT:
        case Kind.FLOAT:
          return Number(n.value);
        case Kind.LIST:
          return n.values.map(parse);
        case Kind.OBJECT:
          return Object.fromEntries(
            n.fields.map((f) => [f.name.value, parse(f.value)]),
          );
        default:
          return null;
      }
    }
    return parse(ast);
  },
});
function authorized(token: unknown) {
  if (!process.env.API_TOKEN) return true;
  const expected = `Bearer ${process.env.API_TOKEN}`;
  return (
    typeof token === "string" &&
    token.length === expected.length &&
    timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  );
}
export async function createApp(store = new Store()) {
  await store.init();
  const service = new Service(store);
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  app.use(express.json({ limit: "2mb" }));
  app.get("/api/health", (_req, res) =>
    res.json({
      status: "ok",
      persistence: process.env.DATABASE_URL ? "postgresql" : "atomic-file",
    }),
  );
  app.use(
    ["/api", "/graphql"],
    rateLimit({
      windowMs: 60000,
      limit: 300,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  app.use(["/api", "/graphql"], (req, res, next) => {
    if (!authorized(req.headers.authorization)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    next();
  });
  const resolvers = {
    JSON: jsonScalar,
    Query: {
      workflows: () => store.data.workflows,
      workflow: (_: unknown, { id }: { id: string }) => store.workflow(id),
      executions: (
        _: unknown,
        args: { workflowId?: string; first?: number; after?: string },
      ) =>
        page(
          store.data.executions.filter(
            (e) => !args.workflowId || e.workflowId === args.workflowId,
          ),
          args.first,
          args.after,
        ),
      execution: (_: unknown, { id }: { id: string }) => store.execution(id),
      nodeExecution: (
        _: unknown,
        { executionId, nodeId }: { executionId: string; nodeId: string },
      ) => store.execution(executionId).nodes[nodeId],
      statistics: (_: unknown, { workflowId }: { workflowId?: string }) => {
        const rows = store.data.executions.filter(
          (e) => !workflowId || e.workflowId === workflowId,
        );
        return {
          total: rows.length,
          success: rows.filter((e) => e.status === "SUCCESS").length,
          failed: rows.filter((e) => e.status === "FAILED").length,
          cancelled: rows.filter((e) => e.status === "CANCELLED").length,
          averageDurationMs:
            rows.reduce((a, b) => a + b.durationMs, 0) / (rows.length || 1),
        };
      },
    },
    Execution: {
      nodes: (e: import("@flowforge/shared-types").Execution) =>
        Object.values(e.nodes),
      logs: (
        e: import("@flowforge/shared-types").Execution,
        args: { first?: number; after?: string },
      ) => page(e.logs, args.first, args.after),
    },
    Mutation: {
      createWorkflow: (_: unknown, { name }: { name: string }) =>
        service.create(name),
      updateWorkflow: (_: unknown, args: Parameters<Service["update"]>[0]) =>
        service.update(args),
      deleteWorkflow: (_: unknown, { id }: { id: string }) =>
        service.remove(id),
      duplicateWorkflow: (_: unknown, { id }: { id: string }) =>
        service.duplicate(id),
      publishWorkflow: (_: unknown, { id }: { id: string }) =>
        service.publish(id),
      restoreVersion: (
        _: unknown,
        { id, versionId }: { id: string; versionId: string },
      ) => service.restore(id, versionId),
      startExecution: (
        _: unknown,
        {
          workflowId,
          input,
          idempotencyKey,
        }: { workflowId: string; input?: unknown; idempotencyKey?: string },
      ) => service.start(workflowId, input, idempotencyKey),
      cancelExecution: (_: unknown, { id }: { id: string }) =>
        service.cancel(id),
    },
    Subscription: Object.fromEntries(
      [
        ["executionUpdated", undefined],
        ["nodeUpdated", "node"],
        ["logAdded", "log"],
      ].map(([field, kind]) => [
        field,
        {
          subscribe: (_: unknown, { executionId }: { executionId: string }) =>
            service.events(executionId, kind),
          resolve: (value: unknown) => value,
        },
      ]),
    ),
  };
  const schema = makeExecutableSchema({ typeDefs, resolvers });
  const apollo = new ApolloServer({
    schema,
    validationRules: [complexityRule],
    introspection: !process.env.API_TOKEN,
  });
  await apollo.start();
  app.use("/graphql", expressMiddleware(apollo));
  app.post("/api/webhooks/:workflowId", async (req, res, next) => {
    try {
      const w = store.workflow(String(req.params.workflowId));
      if (!w.graph.nodes.some((n) => n.type === "webhook")) {
        res.status(400).json({ error: "Workflow has no webhook trigger" });
        return;
      }
      const e = await service.start(
        w.id,
        req.body,
        req.header("Idempotency-Key"),
      );
      res.status(202).json({ executionId: e.id });
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/workflows/:id/export", (req, res, next) => {
    try {
      const w = store.workflow(String(req.params.id));
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="workflow-${w.id}.json"`,
      );
      res.json({
        format: "flowforge/v1",
        name: w.name,
        description: w.description,
        graph: w.graph,
      });
    } catch (e) {
      next(e);
    }
  });
  app.post("/api/workflows/import", async (req, res, next) => {
    try {
      const graph = service.validate(req.body.graph);
      const w = await service.create(
        String(req.body.name ?? "Imported workflow"),
      );
      await service.update({
        id: w.id,
        name: w.name,
        description: String(req.body.description ?? ""),
        graph,
        revision: w.revision,
      });
      res.status(201).json(w);
    } catch (e) {
      next(e);
    }
  });
  app.get("/api/executions/:id/logs/export", (req, res, next) => {
    try {
      const e = store.execution(String(req.params.id));
      res.type("application/x-ndjson");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="execution-${e.id}.ndjson"`,
      );
      res.send(e.logs.map((l) => JSON.stringify(l)).join("\n"));
    } catch (e) {
      next(e);
    }
  });
  app.use(express.static("dist/web"));
  app.get("/{*path}", (_req, res) =>
    res.sendFile("dist/web/index.html", { root: process.cwd() }),
  );
  app.use(
    (
      error: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => res.status(400).json({ error: error.message }),
  );
  const server = createServer(app);
  const ws = new WebSocketServer({
    server,
    path: "/graphql",
    maxPayload: 65536,
  });
  const socketCleanup = useServer(
    {
      schema,
      onConnect: (ctx) => authorized(ctx.connectionParams?.Authorization),
      onSubscribe: (_ctx, _id, payload) => {
        const { parse, validate } = requireGraphql;
        const document = parse(payload.query);
        let count = 0;
        visit(document, {
          Field() {
            count++;
          },
        });
        if (count > 250)
          return [new GraphQLError("Query complexity limit exceeded")];
        const errors = validate(schema, document, [complexityRule]);
        return errors.length ? errors : undefined;
      },
    },
    ws,
  );
  return {
    app,
    server,
    store,
    service,
    apollo,
    async close() {
      await socketCleanup.dispose();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await service.close();
      await apollo.stop();
    },
  };
}
import * as requireGraphql from "graphql";
