import { ApolloClient, InMemoryCache, HttpLink, split } from "@apollo/client";
import { GraphQLWsLink } from "@apollo/client/link/subscriptions";
import { getMainDefinition } from "@apollo/client/utilities";
import { createClient } from "graphql-ws";
import type { Execution, Graph, Workflow } from "@flowforge/shared-types";
export * from "./generated";
export const createCache = () =>
  new InMemoryCache({
    typePolicies: {
      Workflow: { keyFields: ["id"] },
      Execution: {
        keyFields: ["id"],
        fields: {
          nodes: { merge: false },
          logs: {
            keyArgs: false,
            merge(existing, incoming, { args }) {
              if (!args?.after) return incoming;
              return {
                ...incoming,
                nodes: [...(existing?.nodes ?? []), ...incoming.nodes],
              };
            },
          },
        },
      },
      Query: {
        fields: {
          executions: {
            keyArgs: ["workflowId"],
            merge(existing, incoming, { args }) {
              return args?.after
                ? {
                    ...incoming,
                    nodes: [...(existing?.nodes ?? []), ...incoming.nodes],
                  }
                : incoming;
            },
          },
        },
      },
      WorkflowGraph: { keyFields: false },
      WorkflowNode: { keyFields: false },
      WorkflowEdge: { keyFields: false },
      NodeExecution: { keyFields: false },
      ExecutionLog: { keyFields: ["id"] },
    },
  });
const token = () => sessionStorage.getItem("flowforge-token");
export function makeClient() {
  const http = new HttpLink({
    uri: "/graphql",
    fetch: (uri, options) => {
      const headers = new Headers(options?.headers);
      const t = token();
      if (t) headers.set("Authorization", `Bearer ${t}`);
      return fetch(uri, { ...options, headers });
    },
  });
  const websocket = new GraphQLWsLink(
    createClient({
      url: `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/graphql`,
      connectionParams: () => ({
        Authorization: token() ? `Bearer ${token()}` : undefined,
      }),
      retryAttempts: 5,
    }),
  );
  return new ApolloClient({
    link: split(
      ({ query }) => {
        const d = getMainDefinition(query);
        return (
          d.kind === "OperationDefinition" && d.operation === "subscription"
        );
      },
      websocket,
      http,
    ),
    cache: createCache(),
    defaultOptions: { watchQuery: { fetchPolicy: "cache-and-network" } },
  });
}
export function toWorkflow(w: {
  id: string;
  name: string;
  description: string;
  tags: string[];
  updatedAt: string;
  revision: number;
  graph: unknown;
  versions: unknown[];
}): Workflow {
  const cleanGraph = (g: unknown): Graph => {
    const graph = g as {
      nodes: Record<string, unknown>[];
      edges: Record<string, unknown>[];
    };
    return {
      nodes: graph.nodes.map(({ __typename: _type, ...n }) =>
        Object.fromEntries(Object.entries(n).filter(([, v]) => v !== null)),
      ) as unknown as Graph["nodes"],
      edges: graph.edges.map(({ __typename: _type, ...e }) =>
        Object.fromEntries(Object.entries(e).filter(([, v]) => v !== null)),
      ) as unknown as Graph["edges"],
    };
  };
  return {
    ...w,
    graph: cleanGraph(w.graph),
    versions: w.versions.map((v) => {
      const version = v as Workflow["versions"][number];
      return { ...version, graph: cleanGraph(version.graph) };
    }),
  };
}
export function toExecution(e: {
  nodes: { nodeId: string }[];
  logs: { nodes: unknown[] };
  graph: unknown;
}): Execution {
  return {
    ...e,
    graph: toWorkflow({
      id: "",
      name: "",
      description: "",
      tags: [],
      updatedAt: "",
      revision: 1,
      versions: [],
      graph: e.graph,
    }).graph,
    nodes: Object.fromEntries(e.nodes.map((n) => [n.nodeId, n])),
    logs: e.logs.nodes,
  } as unknown as Execution;
}
