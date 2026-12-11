import type { CodegenConfig } from "@graphql-codegen/cli";
const config: CodegenConfig = {
  schema: "apps/api/src/schema.graphql",
  documents: "packages/api-client/src/operations.graphql",
  generates: {
    "packages/api-client/src/generated.ts": {
      plugins: ["typescript", "typescript-operations", "typed-document-node"],
      config: {
        scalars: { JSON: { input: "unknown", output: "unknown" } },
        avoidOptionals: true,
      },
    },
  },
};
export default config;
