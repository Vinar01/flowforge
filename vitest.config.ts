import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: {
    alias: { graphql: fileURLToPath(new URL("./node_modules/graphql/index.js", import.meta.url)), ...Object.fromEntries(
      [
        "shared-types",
        "graph-utils",
        "workflow-engine",
        "ui",
        "api-client",
      ].map((n) => [
        `@flowforge/${n}`,
        fileURLToPath(
          new URL(
            `./packages/${n}/src/${n === "ui" ? "index.tsx" : "index.ts"}`,
            import.meta.url,
          ),
        ),
      ]),
    )},
  },
  test: {
    include: ["packages/**/*.test.{ts,tsx}", "apps/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**", "apps/api/src/**"],
      exclude: [
        "**/*.test.*",
        "**/*.stories.*",
        "**/generated.ts",
        "apps/api/src/index.ts",
      ],
      reporter: ["text", "json-summary", "html"],
    },
  },
});
