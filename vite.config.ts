import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

// The package source lives in the sibling ../form-render/src and is aliased here
// for dev + build. (For a fully decoupled deploy, swap these aliases for the
// published "schema-form-engine" npm package.)
const pkg = resolve(__dirname, "..", "form-render", "src");

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "schema-form-engine/adapters/html": resolve(pkg, "adapters", "html.tsx"),
      "schema-form-engine": resolve(pkg, "index.ts"),
      "@": resolve(__dirname, "src"),
    },
  },
});
