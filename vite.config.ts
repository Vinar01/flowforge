import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  root: "apps/web",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: Object.fromEntries(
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
    ),
  },
  server: {
    port: 5173,
    proxy: {
      "/graphql": { target: "http://127.0.0.1:4000", ws: true },
      "/api": "http://127.0.0.1:4000",
    },
  },
  build: { outDir: "../../dist/web", emptyOutDir: true },
});
