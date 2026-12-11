import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";
import { fileURLToPath } from "node:url";
const config: StorybookConfig = {
  stories: ["../packages/ui/src/**/*.stories.tsx"],
  framework: "@storybook/react-vite",
  async viteFinal(config) {
    return mergeConfig(config, {
      root: process.cwd(),
      resolve: {
        alias: {
          "@flowforge/shared-types": fileURLToPath(
            new URL("../packages/shared-types/src/index.ts", import.meta.url),
          ),
        },
      },
    });
  },
};
export default config;
