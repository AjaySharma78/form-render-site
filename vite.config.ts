import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The form engine is consumed as the installed "schema-form-engine" package
// (currently the packed 2.0.0-rc.1 tarball; the registry version after
// publish), so the site builds standalone anywhere. To develop against the
// local engine source instead, restore the aliases documented in README.md
// ("Develop against the local engine source").
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
});
