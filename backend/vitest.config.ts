import { defineConfig } from "vitest/config";

// Backend unit tests run in a Node environment against pure functions and a
// mocked Prisma client — no database is required, so the suite runs in CI
// without spinning up Postgres.
export default defineConfig({
    test: {
        environment: "node",
        include: ["src/**/*.{test,spec}.ts"],
        coverage: {
            provider: "v8",
            reporter: ["text", "text-summary"],
            include: ["src/utils/layout/**"],
            exclude: ["src/**/*.{test,spec}.ts", "src/generated/**"],
        },
    },
});
