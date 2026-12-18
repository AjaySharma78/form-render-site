import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// unit tests for pure site modules; the builder logic and its tests now live in
// schema-form-engine/builder. UI is covered by tsc + build
export default defineConfig({
  resolve: { alias: { "@": resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
