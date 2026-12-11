import { TypedDocumentNode as DocumentNode } from "@graphql-typed-document-node/core";
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = {
  [K in keyof T]: T[K];
};
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & {
  [SubKey in K]?: Maybe<T[SubKey]>;
};
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & {
  [SubKey in K]: Maybe<T[SubKey]>;
};
export type MakeEmpty<
  T extends { [key: string]: unknown },
  K extends keyof T,
> = { [_ in K]?: never };
export type Incremental<T> =
  | T
  | {
      [P in keyof T]?: P extends " $fragmentName" | "__typename" ? T[P] : never;
    };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  JSON: { input: unknown; output: unknown };
};

export type Execution = {
  __typename?: "Execution";
  completedAt: Maybe<Scalars["String"]["output"]>;
  durationMs: Scalars["Float"]["output"];
  graph: WorkflowGraph;
  id: Scalars["ID"]["output"];
  logs: LogConnection;
  nodes: Array<NodeExecution>;
  startedAt: Scalars["String"]["output"];
  status: Scalars["String"]["output"];
  versionId: Scalars["String"]["output"];
  workflowId: Scalars["ID"]["output"];
  workflowName: Scalars["String"]["output"];
};

export type ExecutionLogsArgs = {
  after: InputMaybe<Scalars["String"]["input"]>;
  first?: InputMaybe<Scalars["Int"]["input"]>;
};

export type ExecutionConnection = {
  __typename?: "ExecutionConnection";
  nodes: Array<Execution>;
  pageInfo: PageInfo;
};

export type ExecutionEvent = {
  __typename?: "ExecutionEvent";
  execution: Execution;
  executionId: Scalars["ID"]["output"];
  kind: Scalars["String"]["output"];
  log: Maybe<ExecutionLog>;
  nodeId: Maybe<Scalars["ID"]["output"]>;
};

export type ExecutionLog = {
  __typename?: "ExecutionLog";
  id: Scalars["ID"]["output"];
  level: Scalars["String"]["output"];
  message: Scalars["String"]["output"];
  nodeId: Maybe<Scalars["ID"]["output"]>;
  timestamp: Scalars["String"]["output"];
};

export type LogConnection = {
  __typename?: "LogConnection";
  nodes: Array<ExecutionLog>;
  pageInfo: PageInfo;
};

export type Mutation = {
  __typename?: "Mutation";
  cancelExecution: Execution;
  createWorkflow: Workflow;
  deleteWorkflow: Scalars["Boolean"]["output"];
  duplicateWorkflow: Workflow;
  publishWorkflow: Workflow;
  restoreVersion: Workflow;
  startExecution: Execution;
  updateWorkflow: Workflow;
};

export type MutationCancelExecutionArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationCreateWorkflowArgs = {
  name: Scalars["String"]["input"];
};

export type MutationDeleteWorkflowArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationDuplicateWorkflowArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationPublishWorkflowArgs = {
  id: Scalars["ID"]["input"];
};

export type MutationRestoreVersionArgs = {
  id: Scalars["ID"]["input"];
  versionId: Scalars["ID"]["input"];
};

export type MutationStartExecutionArgs = {
  idempotencyKey: InputMaybe<Scalars["String"]["input"]>;
  input: InputMaybe<Scalars["JSON"]["input"]>;
  workflowId: Scalars["ID"]["input"];
};

export type MutationUpdateWorkflowArgs = {
  description: Scalars["String"]["input"];
  graph: Scalars["JSON"]["input"];
  id: Scalars["ID"]["input"];
  name: Scalars["String"]["input"];
  revision: Scalars["Int"]["input"];
};

export type NodeExecution = {
  __typename?: "NodeExecution";
  attempts: Scalars["Int"]["output"];
  completedAt: Maybe<Scalars["String"]["output"]>;
  durationMs: Scalars["Float"]["output"];
  error: Maybe<Scalars["String"]["output"]>;
  input: Maybe<Scalars["JSON"]["output"]>;
  nodeId: Scalars["ID"]["output"];
  output: Maybe<Scalars["JSON"]["output"]>;
  startedAt: Maybe<Scalars["String"]["output"]>;
  status: Scalars["String"]["output"];
};

export type PageInfo = {
  __typename?: "PageInfo";
  endCursor: Maybe<Scalars["String"]["output"]>;
  hasNextPage: Scalars["Boolean"]["output"];
};

export type Query = {
  __typename?: "Query";
  execution: Execution;
  executions: ExecutionConnection;
  nodeExecution: Maybe<NodeExecution>;
  statistics: Statistics;
  workflow: Workflow;
  workflows: Array<Workflow>;
};

export type QueryExecutionArgs = {
  id: Scalars["ID"]["input"];
};

export type QueryExecutionsArgs = {
  after: InputMaybe<Scalars["String"]["input"]>;
  first?: InputMaybe<Scalars["Int"]["input"]>;
  workflowId: InputMaybe<Scalars["ID"]["input"]>;
};

export type QueryNodeExecutionArgs = {
  executionId: Scalars["ID"]["input"];
  nodeId: Scalars["ID"]["input"];
};

export type QueryStatisticsArgs = {
  workflowId: InputMaybe<Scalars["ID"]["input"]>;
};

export type QueryWorkflowArgs = {
  id: Scalars["ID"]["input"];
};

export type Statistics = {
  __typename?: "Statistics";
  averageDurationMs: Scalars["Float"]["output"];
  cancelled: Scalars["Int"]["output"];
  failed: Scalars["Int"]["output"];
  success: Scalars["Int"]["output"];
  total: Scalars["Int"]["output"];
};

export type Subscription = {
  __typename?: "Subscription";
  executionUpdated: ExecutionEvent;
  logAdded: ExecutionEvent;
  nodeUpdated: ExecutionEvent;
};

export type SubscriptionExecutionUpdatedArgs = {
  executionId: Scalars["ID"]["input"];
};

export type SubscriptionLogAddedArgs = {
  executionId: Scalars["ID"]["input"];
};

export type SubscriptionNodeUpdatedArgs = {
  executionId: Scalars["ID"]["input"];
};

export type Workflow = {
  __typename?: "Workflow";
  description: Scalars["String"]["output"];
  graph: WorkflowGraph;
  id: Scalars["ID"]["output"];
  name: Scalars["String"]["output"];
  revision: Scalars["Int"]["output"];
  tags: Array<Scalars["String"]["output"]>;
  updatedAt: Scalars["String"]["output"];
  versions: Array<WorkflowVersion>;
};

export type WorkflowEdge = {
  __typename?: "WorkflowEdge";
  id: Scalars["ID"]["output"];
  source: Scalars["ID"]["output"];
  sourceHandle: Maybe<Scalars["String"]["output"]>;
  target: Scalars["ID"]["output"];
  targetHandle: Maybe<Scalars["String"]["output"]>;
};

export type WorkflowGraph = {
  __typename?: "WorkflowGraph";
  edges: Array<WorkflowEdge>;
  nodes: Array<WorkflowNode>;
};

export type WorkflowNode = {
  __typename?: "WorkflowNode";
  config: Scalars["JSON"]["output"];
  id: Scalars["ID"]["output"];
  label: Scalars["String"]["output"];
  position: Scalars["JSON"]["output"];
  retry: Maybe<Scalars["JSON"]["output"]>;
  timeoutMs: Maybe<Scalars["Int"]["output"]>;
  type: Scalars["String"]["output"];
};

export type WorkflowVersion = {
  __typename?: "WorkflowVersion";
  createdAt: Scalars["String"]["output"];
  graph: WorkflowGraph;
  id: Scalars["ID"]["output"];
  number: Scalars["Int"]["output"];
};

export type GraphFieldsFragment = {
  __typename?: "WorkflowGraph";
  nodes: Array<{
    __typename?: "WorkflowNode";
    id: string;
    type: string;
    label: string;
    position: unknown;
    config: unknown;
    retry: unknown | null;
    timeoutMs: number | null;
  }>;
  edges: Array<{
    __typename?: "WorkflowEdge";
    id: string;
    source: string;
    target: string;
    sourceHandle: string | null;
    targetHandle: string | null;
  }>;
};

export type WorkflowFieldsFragment = {
  __typename?: "Workflow";
  id: string;
  name: string;
  description: string;
  tags: Array<string>;
  updatedAt: string;
  revision: number;
  graph: {
    __typename?: "WorkflowGraph";
    nodes: Array<{
      __typename?: "WorkflowNode";
      id: string;
      type: string;
      label: string;
      position: unknown;
      config: unknown;
      retry: unknown | null;
      timeoutMs: number | null;
    }>;
    edges: Array<{
      __typename?: "WorkflowEdge";
      id: string;
      source: string;
      target: string;
      sourceHandle: string | null;
      targetHandle: string | null;
    }>;
  };
  versions: Array<{
    __typename?: "WorkflowVersion";
    id: string;
    number: number;
    createdAt: string;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
  }>;
};

export type ExecutionFieldsFragment = {
  __typename?: "Execution";
  id: string;
  workflowId: string;
  workflowName: string;
  versionId: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  durationMs: number;
  graph: {
    __typename?: "WorkflowGraph";
    nodes: Array<{
      __typename?: "WorkflowNode";
      id: string;
      type: string;
      label: string;
      position: unknown;
      config: unknown;
      retry: unknown | null;
      timeoutMs: number | null;
    }>;
    edges: Array<{
      __typename?: "WorkflowEdge";
      id: string;
      source: string;
      target: string;
      sourceHandle: string | null;
      targetHandle: string | null;
    }>;
  };
  nodes: Array<{
    __typename?: "NodeExecution";
    nodeId: string;
    status: string;
    input: unknown | null;
    output: unknown | null;
    error: string | null;
    startedAt: string | null;
    completedAt: string | null;
    durationMs: number;
    attempts: number;
  }>;
  logs: {
    __typename?: "LogConnection";
    nodes: Array<{
      __typename?: "ExecutionLog";
      id: string;
      timestamp: string;
      nodeId: string | null;
      level: string;
      message: string;
    }>;
    pageInfo: {
      __typename?: "PageInfo";
      endCursor: string | null;
      hasNextPage: boolean;
    };
  };
};

export type WorkflowsQueryVariables = Exact<{ [key: string]: never }>;

export type WorkflowsQuery = {
  __typename?: "Query";
  workflows: Array<{
    __typename?: "Workflow";
    id: string;
    name: string;
    description: string;
    tags: Array<string>;
    updatedAt: string;
    revision: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    versions: Array<{
      __typename?: "WorkflowVersion";
      id: string;
      number: number;
      createdAt: string;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
    }>;
  }>;
};

export type HistoryQueryVariables = Exact<{
  workflowId: InputMaybe<Scalars["ID"]["input"]>;
  after: InputMaybe<Scalars["String"]["input"]>;
}>;

export type HistoryQuery = {
  __typename?: "Query";
  executions: {
    __typename?: "ExecutionConnection";
    nodes: Array<{
      __typename?: "Execution";
      id: string;
      workflowId: string;
      workflowName: string;
      versionId: string;
      status: string;
      startedAt: string;
      completedAt: string | null;
      durationMs: number;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
      nodes: Array<{
        __typename?: "NodeExecution";
        nodeId: string;
        status: string;
        input: unknown | null;
        output: unknown | null;
        error: string | null;
        startedAt: string | null;
        completedAt: string | null;
        durationMs: number;
        attempts: number;
      }>;
      logs: {
        __typename?: "LogConnection";
        nodes: Array<{
          __typename?: "ExecutionLog";
          id: string;
          timestamp: string;
          nodeId: string | null;
          level: string;
          message: string;
        }>;
        pageInfo: {
          __typename?: "PageInfo";
          endCursor: string | null;
          hasNextPage: boolean;
        };
      };
    }>;
    pageInfo: {
      __typename?: "PageInfo";
      endCursor: string | null;
      hasNextPage: boolean;
    };
  };
};

export type ExecutionDetailQueryVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type ExecutionDetailQuery = {
  __typename?: "Query";
  execution: {
    __typename?: "Execution";
    id: string;
    workflowId: string;
    workflowName: string;
    versionId: string;
    status: string;
    startedAt: string;
    completedAt: string | null;
    durationMs: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    nodes: Array<{
      __typename?: "NodeExecution";
      nodeId: string;
      status: string;
      input: unknown | null;
      output: unknown | null;
      error: string | null;
      startedAt: string | null;
      completedAt: string | null;
      durationMs: number;
      attempts: number;
    }>;
    logs: {
      __typename?: "LogConnection";
      nodes: Array<{
        __typename?: "ExecutionLog";
        id: string;
        timestamp: string;
        nodeId: string | null;
        level: string;
        message: string;
      }>;
      pageInfo: {
        __typename?: "PageInfo";
        endCursor: string | null;
        hasNextPage: boolean;
      };
    };
  };
};

export type LogsQueryVariables = Exact<{
  id: Scalars["ID"]["input"];
  after: InputMaybe<Scalars["String"]["input"]>;
}>;

export type LogsQuery = {
  __typename?: "Query";
  execution: {
    __typename?: "Execution";
    id: string;
    logs: {
      __typename?: "LogConnection";
      nodes: Array<{
        __typename?: "ExecutionLog";
        id: string;
        timestamp: string;
        nodeId: string | null;
        level: string;
        message: string;
      }>;
      pageInfo: {
        __typename?: "PageInfo";
        endCursor: string | null;
        hasNextPage: boolean;
      };
    };
  };
};

export type CreateMutationVariables = Exact<{
  name: Scalars["String"]["input"];
}>;

export type CreateMutation = {
  __typename?: "Mutation";
  createWorkflow: {
    __typename?: "Workflow";
    id: string;
    name: string;
    description: string;
    tags: Array<string>;
    updatedAt: string;
    revision: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    versions: Array<{
      __typename?: "WorkflowVersion";
      id: string;
      number: number;
      createdAt: string;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
    }>;
  };
};

export type SaveMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
  name: Scalars["String"]["input"];
  description: Scalars["String"]["input"];
  graph: Scalars["JSON"]["input"];
  revision: Scalars["Int"]["input"];
}>;

export type SaveMutation = {
  __typename?: "Mutation";
  updateWorkflow: {
    __typename?: "Workflow";
    id: string;
    name: string;
    description: string;
    tags: Array<string>;
    updatedAt: string;
    revision: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    versions: Array<{
      __typename?: "WorkflowVersion";
      id: string;
      number: number;
      createdAt: string;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
    }>;
  };
};

export type PublishMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type PublishMutation = {
  __typename?: "Mutation";
  publishWorkflow: {
    __typename?: "Workflow";
    id: string;
    name: string;
    description: string;
    tags: Array<string>;
    updatedAt: string;
    revision: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    versions: Array<{
      __typename?: "WorkflowVersion";
      id: string;
      number: number;
      createdAt: string;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
    }>;
  };
};

export type RestoreMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
  versionId: Scalars["ID"]["input"];
}>;

export type RestoreMutation = {
  __typename?: "Mutation";
  restoreVersion: {
    __typename?: "Workflow";
    id: string;
    name: string;
    description: string;
    tags: Array<string>;
    updatedAt: string;
    revision: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    versions: Array<{
      __typename?: "WorkflowVersion";
      id: string;
      number: number;
      createdAt: string;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
    }>;
  };
};

export type DuplicateMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type DuplicateMutation = {
  __typename?: "Mutation";
  duplicateWorkflow: {
    __typename?: "Workflow";
    id: string;
    name: string;
    description: string;
    tags: Array<string>;
    updatedAt: string;
    revision: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    versions: Array<{
      __typename?: "WorkflowVersion";
      id: string;
      number: number;
      createdAt: string;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
    }>;
  };
};

export type DeleteMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type DeleteMutation = {
  __typename?: "Mutation";
  deleteWorkflow: boolean;
};

export type RunMutationVariables = Exact<{
  workflowId: Scalars["ID"]["input"];
  idempotencyKey: InputMaybe<Scalars["String"]["input"]>;
}>;

export type RunMutation = {
  __typename?: "Mutation";
  startExecution: {
    __typename?: "Execution";
    id: string;
    workflowId: string;
    workflowName: string;
    versionId: string;
    status: string;
    startedAt: string;
    completedAt: string | null;
    durationMs: number;
    graph: {
      __typename?: "WorkflowGraph";
      nodes: Array<{
        __typename?: "WorkflowNode";
        id: string;
        type: string;
        label: string;
        position: unknown;
        config: unknown;
        retry: unknown | null;
        timeoutMs: number | null;
      }>;
      edges: Array<{
        __typename?: "WorkflowEdge";
        id: string;
        source: string;
        target: string;
        sourceHandle: string | null;
        targetHandle: string | null;
      }>;
    };
    nodes: Array<{
      __typename?: "NodeExecution";
      nodeId: string;
      status: string;
      input: unknown | null;
      output: unknown | null;
      error: string | null;
      startedAt: string | null;
      completedAt: string | null;
      durationMs: number;
      attempts: number;
    }>;
    logs: {
      __typename?: "LogConnection";
      nodes: Array<{
        __typename?: "ExecutionLog";
        id: string;
        timestamp: string;
        nodeId: string | null;
        level: string;
        message: string;
      }>;
      pageInfo: {
        __typename?: "PageInfo";
        endCursor: string | null;
        hasNextPage: boolean;
      };
    };
  };
};

export type CancelMutationVariables = Exact<{
  id: Scalars["ID"]["input"];
}>;

export type CancelMutation = {
  __typename?: "Mutation";
  cancelExecution: { __typename?: "Execution"; id: string; status: string };
};

export type LiveSubscriptionVariables = Exact<{
  executionId: Scalars["ID"]["input"];
}>;

export type LiveSubscription = {
  __typename?: "Subscription";
  executionUpdated: {
    __typename?: "ExecutionEvent";
    executionId: string;
    kind: string;
    nodeId: string | null;
    log: {
      __typename?: "ExecutionLog";
      id: string;
      timestamp: string;
      nodeId: string | null;
      level: string;
      message: string;
    } | null;
    execution: {
      __typename?: "Execution";
      id: string;
      workflowId: string;
      workflowName: string;
      versionId: string;
      status: string;
      startedAt: string;
      completedAt: string | null;
      durationMs: number;
      graph: {
        __typename?: "WorkflowGraph";
        nodes: Array<{
          __typename?: "WorkflowNode";
          id: string;
          type: string;
          label: string;
          position: unknown;
          config: unknown;
          retry: unknown | null;
          timeoutMs: number | null;
        }>;
        edges: Array<{
          __typename?: "WorkflowEdge";
          id: string;
          source: string;
          target: string;
          sourceHandle: string | null;
          targetHandle: string | null;
        }>;
      };
      nodes: Array<{
        __typename?: "NodeExecution";
        nodeId: string;
        status: string;
        input: unknown | null;
        output: unknown | null;
        error: string | null;
        startedAt: string | null;
        completedAt: string | null;
        durationMs: number;
        attempts: number;
      }>;
      logs: {
        __typename?: "LogConnection";
        nodes: Array<{
          __typename?: "ExecutionLog";
          id: string;
          timestamp: string;
          nodeId: string | null;
          level: string;
          message: string;
        }>;
        pageInfo: {
          __typename?: "PageInfo";
          endCursor: string | null;
          hasNextPage: boolean;
        };
      };
    };
  };
};

export const GraphFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<GraphFieldsFragment, unknown>;
export const WorkflowFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "WorkflowFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Workflow" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "tags" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "revision" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "versions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "number" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "graph" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "GraphFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<WorkflowFieldsFragment, unknown>;
export const ExecutionFieldsFragmentDoc = {
  kind: "Document",
  definitions: [
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "ExecutionFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Execution" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "workflowId" } },
          { kind: "Field", name: { kind: "Name", value: "workflowName" } },
          { kind: "Field", name: { kind: "Name", value: "versionId" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "completedAt" } },
          { kind: "Field", name: { kind: "Name", value: "durationMs" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "nodeId" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "input" } },
                { kind: "Field", name: { kind: "Name", value: "output" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "startedAt" } },
                { kind: "Field", name: { kind: "Name", value: "completedAt" } },
                { kind: "Field", name: { kind: "Name", value: "durationMs" } },
                { kind: "Field", name: { kind: "Name", value: "attempts" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "logs" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "first" },
                value: { kind: "IntValue", value: "200" },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "nodes" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "timestamp" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "nodeId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "level" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "message" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pageInfo" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "endCursor" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "hasNextPage" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ExecutionFieldsFragment, unknown>;
export const WorkflowsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "Workflows" },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "workflows" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "WorkflowFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "WorkflowFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Workflow" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "tags" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "revision" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "versions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "number" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "graph" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "GraphFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<WorkflowsQuery, WorkflowsQueryVariables>;
export const HistoryDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "History" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "workflowId" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "after" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "executions" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "workflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "workflowId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "first" },
                value: { kind: "IntValue", value: "100" },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "after" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "after" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "nodes" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "ExecutionFields" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pageInfo" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "endCursor" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "hasNextPage" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "ExecutionFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Execution" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "workflowId" } },
          { kind: "Field", name: { kind: "Name", value: "workflowName" } },
          { kind: "Field", name: { kind: "Name", value: "versionId" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "completedAt" } },
          { kind: "Field", name: { kind: "Name", value: "durationMs" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "nodeId" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "input" } },
                { kind: "Field", name: { kind: "Name", value: "output" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "startedAt" } },
                { kind: "Field", name: { kind: "Name", value: "completedAt" } },
                { kind: "Field", name: { kind: "Name", value: "durationMs" } },
                { kind: "Field", name: { kind: "Name", value: "attempts" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "logs" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "first" },
                value: { kind: "IntValue", value: "200" },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "nodes" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "timestamp" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "nodeId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "level" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "message" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pageInfo" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "endCursor" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "hasNextPage" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<HistoryQuery, HistoryQueryVariables>;
export const ExecutionDetailDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "ExecutionDetail" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "execution" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "ExecutionFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "ExecutionFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Execution" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "workflowId" } },
          { kind: "Field", name: { kind: "Name", value: "workflowName" } },
          { kind: "Field", name: { kind: "Name", value: "versionId" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "completedAt" } },
          { kind: "Field", name: { kind: "Name", value: "durationMs" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "nodeId" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "input" } },
                { kind: "Field", name: { kind: "Name", value: "output" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "startedAt" } },
                { kind: "Field", name: { kind: "Name", value: "completedAt" } },
                { kind: "Field", name: { kind: "Name", value: "durationMs" } },
                { kind: "Field", name: { kind: "Name", value: "attempts" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "logs" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "first" },
                value: { kind: "IntValue", value: "200" },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "nodes" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "timestamp" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "nodeId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "level" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "message" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pageInfo" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "endCursor" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "hasNextPage" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ExecutionDetailQuery,
  ExecutionDetailQueryVariables
>;
export const LogsDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "query",
      name: { kind: "Name", value: "Logs" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "after" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "execution" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "logs" },
                  arguments: [
                    {
                      kind: "Argument",
                      name: { kind: "Name", value: "first" },
                      value: { kind: "IntValue", value: "200" },
                    },
                    {
                      kind: "Argument",
                      name: { kind: "Name", value: "after" },
                      value: {
                        kind: "Variable",
                        name: { kind: "Name", value: "after" },
                      },
                    },
                  ],
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "nodes" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "id" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "timestamp" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "nodeId" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "level" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "message" },
                            },
                          ],
                        },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "pageInfo" },
                        selectionSet: {
                          kind: "SelectionSet",
                          selections: [
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "endCursor" },
                            },
                            {
                              kind: "Field",
                              name: { kind: "Name", value: "hasNextPage" },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<LogsQuery, LogsQueryVariables>;
export const CreateDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Create" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "createWorkflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "WorkflowFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "WorkflowFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Workflow" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "tags" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "revision" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "versions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "number" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "graph" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "GraphFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<CreateMutation, CreateMutationVariables>;
export const SaveDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Save" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "name" } },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "description" },
          },
          type: {
            kind: "NonNullType",
            type: {
              kind: "NamedType",
              name: { kind: "Name", value: "String" },
            },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "graph" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "JSON" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "revision" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "Int" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "updateWorkflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "name" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "name" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "description" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "description" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "graph" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "graph" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "revision" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "revision" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "WorkflowFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "WorkflowFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Workflow" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "tags" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "revision" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "versions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "number" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "graph" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "GraphFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<SaveMutation, SaveMutationVariables>;
export const PublishDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Publish" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "publishWorkflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "WorkflowFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "WorkflowFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Workflow" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "tags" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "revision" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "versions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "number" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "graph" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "GraphFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<PublishMutation, PublishMutationVariables>;
export const RestoreDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Restore" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "versionId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "restoreVersion" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "versionId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "versionId" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "WorkflowFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "WorkflowFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Workflow" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "tags" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "revision" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "versions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "number" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "graph" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "GraphFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<RestoreMutation, RestoreMutationVariables>;
export const DuplicateDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Duplicate" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "duplicateWorkflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "WorkflowFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "WorkflowFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Workflow" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "name" } },
          { kind: "Field", name: { kind: "Name", value: "description" } },
          { kind: "Field", name: { kind: "Name", value: "tags" } },
          { kind: "Field", name: { kind: "Name", value: "updatedAt" } },
          { kind: "Field", name: { kind: "Name", value: "revision" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "versions" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "number" } },
                { kind: "Field", name: { kind: "Name", value: "createdAt" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "graph" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "GraphFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DuplicateMutation, DuplicateMutationVariables>;
export const DeleteDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Delete" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "deleteWorkflow" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DeleteMutation, DeleteMutationVariables>;
export const RunDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Run" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "workflowId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "idempotencyKey" },
          },
          type: { kind: "NamedType", name: { kind: "Name", value: "String" } },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "startExecution" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "workflowId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "workflowId" },
                },
              },
              {
                kind: "Argument",
                name: { kind: "Name", value: "idempotencyKey" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "idempotencyKey" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "ExecutionFields" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "ExecutionFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Execution" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "workflowId" } },
          { kind: "Field", name: { kind: "Name", value: "workflowName" } },
          { kind: "Field", name: { kind: "Name", value: "versionId" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "completedAt" } },
          { kind: "Field", name: { kind: "Name", value: "durationMs" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "nodeId" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "input" } },
                { kind: "Field", name: { kind: "Name", value: "output" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "startedAt" } },
                { kind: "Field", name: { kind: "Name", value: "completedAt" } },
                { kind: "Field", name: { kind: "Name", value: "durationMs" } },
                { kind: "Field", name: { kind: "Name", value: "attempts" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "logs" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "first" },
                value: { kind: "IntValue", value: "200" },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "nodes" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "timestamp" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "nodeId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "level" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "message" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pageInfo" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "endCursor" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "hasNextPage" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<RunMutation, RunMutationVariables>;
export const CancelDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "mutation",
      name: { kind: "Name", value: "Cancel" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: { kind: "Variable", name: { kind: "Name", value: "id" } },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "cancelExecution" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "id" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "id" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<CancelMutation, CancelMutationVariables>;
export const LiveDocument = {
  kind: "Document",
  definitions: [
    {
      kind: "OperationDefinition",
      operation: "subscription",
      name: { kind: "Name", value: "Live" },
      variableDefinitions: [
        {
          kind: "VariableDefinition",
          variable: {
            kind: "Variable",
            name: { kind: "Name", value: "executionId" },
          },
          type: {
            kind: "NonNullType",
            type: { kind: "NamedType", name: { kind: "Name", value: "ID" } },
          },
        },
      ],
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "executionUpdated" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "executionId" },
                value: {
                  kind: "Variable",
                  name: { kind: "Name", value: "executionId" },
                },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "executionId" } },
                { kind: "Field", name: { kind: "Name", value: "kind" } },
                { kind: "Field", name: { kind: "Name", value: "nodeId" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "log" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "timestamp" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "nodeId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "level" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "message" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "execution" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "FragmentSpread",
                        name: { kind: "Name", value: "ExecutionFields" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "GraphFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "WorkflowGraph" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "type" } },
                { kind: "Field", name: { kind: "Name", value: "label" } },
                { kind: "Field", name: { kind: "Name", value: "position" } },
                { kind: "Field", name: { kind: "Name", value: "config" } },
                { kind: "Field", name: { kind: "Name", value: "retry" } },
                { kind: "Field", name: { kind: "Name", value: "timeoutMs" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "edges" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "id" } },
                { kind: "Field", name: { kind: "Name", value: "source" } },
                { kind: "Field", name: { kind: "Name", value: "target" } },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "sourceHandle" },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "targetHandle" },
                },
              ],
            },
          },
        ],
      },
    },
    {
      kind: "FragmentDefinition",
      name: { kind: "Name", value: "ExecutionFields" },
      typeCondition: {
        kind: "NamedType",
        name: { kind: "Name", value: "Execution" },
      },
      selectionSet: {
        kind: "SelectionSet",
        selections: [
          { kind: "Field", name: { kind: "Name", value: "id" } },
          { kind: "Field", name: { kind: "Name", value: "workflowId" } },
          { kind: "Field", name: { kind: "Name", value: "workflowName" } },
          { kind: "Field", name: { kind: "Name", value: "versionId" } },
          { kind: "Field", name: { kind: "Name", value: "status" } },
          { kind: "Field", name: { kind: "Name", value: "startedAt" } },
          { kind: "Field", name: { kind: "Name", value: "completedAt" } },
          { kind: "Field", name: { kind: "Name", value: "durationMs" } },
          {
            kind: "Field",
            name: { kind: "Name", value: "graph" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "FragmentSpread",
                  name: { kind: "Name", value: "GraphFields" },
                },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "nodes" },
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                { kind: "Field", name: { kind: "Name", value: "nodeId" } },
                { kind: "Field", name: { kind: "Name", value: "status" } },
                { kind: "Field", name: { kind: "Name", value: "input" } },
                { kind: "Field", name: { kind: "Name", value: "output" } },
                { kind: "Field", name: { kind: "Name", value: "error" } },
                { kind: "Field", name: { kind: "Name", value: "startedAt" } },
                { kind: "Field", name: { kind: "Name", value: "completedAt" } },
                { kind: "Field", name: { kind: "Name", value: "durationMs" } },
                { kind: "Field", name: { kind: "Name", value: "attempts" } },
              ],
            },
          },
          {
            kind: "Field",
            name: { kind: "Name", value: "logs" },
            arguments: [
              {
                kind: "Argument",
                name: { kind: "Name", value: "first" },
                value: { kind: "IntValue", value: "200" },
              },
            ],
            selectionSet: {
              kind: "SelectionSet",
              selections: [
                {
                  kind: "Field",
                  name: { kind: "Name", value: "nodes" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      { kind: "Field", name: { kind: "Name", value: "id" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "timestamp" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "nodeId" },
                      },
                      { kind: "Field", name: { kind: "Name", value: "level" } },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "message" },
                      },
                    ],
                  },
                },
                {
                  kind: "Field",
                  name: { kind: "Name", value: "pageInfo" },
                  selectionSet: {
                    kind: "SelectionSet",
                    selections: [
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "endCursor" },
                      },
                      {
                        kind: "Field",
                        name: { kind: "Name", value: "hasNextPage" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<LiveSubscription, LiveSubscriptionVariables>;
