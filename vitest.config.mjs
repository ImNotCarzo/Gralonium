import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.mjs"],
    coverage: {
      provider: "v8",
      include: ["lib/**/*.js"],
      reporter: ["text", "text-summary"],
      reportsDirectory: "coverage",
      thresholds: {
        lines: 75,
        functions: 70,
        branches: 65,
        statements: 75,
      },
    },
  },
});
