import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // The real module throws outside a server build. Next still enforces it in the app.
      "server-only": path("./node_modules/server-only/empty.js"),
    },
  },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
