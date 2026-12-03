import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "src"),
    },
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // Server tests spin up an in-memory SQLite database and apply migrations.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
