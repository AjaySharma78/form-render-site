import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// unit tests for pure site modules (builder model); UI is covered by tsc + build
export default defineConfig({
  resolve: { alias: { "@": resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
