import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: false,
		environment: "node",
		exclude: ["**/node_modules/**", "**/dist/**", ".pi/**"],
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			include: ["packages/*/src/**/*.ts"],
			exclude: ["packages/*/src/**/*.test.ts", "packages/*/src/index.ts"],
			thresholds: {
				statements: 27,
				branches: 30,
				functions: 29,
				lines: 27,
			},
		},
	},
});
