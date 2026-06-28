import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function createMockPi(): ExtensionAPI {
	const tools: Array<Record<string, unknown>> = [];
	return {
		registerTool: vi.fn((t) => tools.push(t)),
	} as unknown as ExtensionAPI;
}

function getTool(mockPi: ExtensionAPI, name: string) {
	const call = (
		mockPi.registerTool as ReturnType<typeof vi.fn>
	).mock.calls.find((c) => c[0].name === name);
	return call?.[0] as Record<string, unknown> | undefined;
}

describe("registerSpecTools", () => {
	let mockPi: ExtensionAPI;
	let tempDir: string;
	let agentDir: string;

	beforeEach(() => {
		vi.restoreAllMocks();
		tempDir = join(tmpdir(), `pi-specs-test-${Date.now()}`);
		agentDir = join(tmpdir(), `pi-specs-agent-${Date.now()}`);
		mkdirSync(tempDir, { recursive: true });
		mkdirSync(agentDir, { recursive: true });
	});

	afterEach(() => {
		try {
			rmSync(tempDir, { recursive: true, force: true });
		} catch {}
		try {
			rmSync(agentDir, { recursive: true, force: true });
		} catch {}
	});

	async function importTools() {
		const { registerSpecTools } = await import("./tools.js");
		return registerSpecTools;
	}

	async function setupTools(planMode = false) {
		mockPi = createMockPi();
		const register = await importTools();
		register(
			mockPi,
			() => tempDir,
			() => planMode,
		);
	}

	describe("spec_create", () => {
		it("creates a spec-kit spec file by default", async () => {
			await setupTools();
			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "spec-kit",
				title: "User Login",
			});
			expect(result.content[0].text).toContain("Created spec:");
			expect(result.content[0].text).toContain(
				"Feature Specification: User Login",
			);
			expect(result.details.path).toBe("specs/user_login.md");
		});

		it("creates an openspec domain spec", async () => {
			await setupTools();
			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "openspec",
				title: "Authentication",
				description: "User auth flows",
			});
			expect(result.content[0].text).toContain("Spec: Authentication");
			expect(result.content[0].text).toContain("GIVEN");
			expect(result.details.path).toBe("specs/authentication.md");
		});

		it("creates a kiro requirements spec", async () => {
			await setupTools();
			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "kiro",
				title: "Payment Gateway",
			});
			expect(result.content[0].text).toContain("Requirements: Payment Gateway");
			expect(result.content[0].text).toContain("REQ-001");
			expect(result.details.path).toBe("specs/payment_gateway.md");
		});

		it("creates a constitution", async () => {
			await setupTools();
			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "constitution",
				title: "My App",
			});
			expect(result.content[0].text).toContain("Constitution: My App");
			expect(result.content[0].text).toContain("Complexity Limits");
		});

		it("uses explicit path when provided", async () => {
			await setupTools();
			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "spec-kit-plan",
				title: "Cart",
				path: "custom/cart-plan.md",
			});
			expect(result.details.path).toBe("custom/cart-plan.md");
			expect(result.content[0].text).toContain("Created spec:");
		});

		it("blocks non-spec files when plan mode is enabled", async () => {
			await setupTools(true);
			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "spec-kit",
				title: "Hack",
				path: "src/evil.js",
			});
			expect(result.isError).toBe(true);
			expect(result.content[0].text).toContain("Blocked");
		});

		it("allows spec files when plan mode is enabled", async () => {
			await setupTools(true);
			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "spec-kit",
				title: "Safe Feature",
			});
			expect(result.isError).toBeFalsy();
			expect(result.content[0].text).toContain("Created spec:");
		});

		it("returns error for disabled template", async () => {
			await setupTools();
			// Create project settings that disable spec-kit
			mkdirSync(join(tempDir, ".pi"), { recursive: true });
			writeFileSync(
				join(tempDir, ".pi", "settings.json"),
				JSON.stringify({ specs: { templates: ["openspec"] } }),
			);

			// Need fresh import to pick up new settings
			vi.resetModules();
			mockPi = createMockPi();
			const { registerSpecTools } = await import("./tools.js");
			registerSpecTools(
				mockPi,
				() => tempDir,
				() => false,
			);

			const tool = getTool(mockPi, "spec_create");
			const result = await (tool as any).execute("", {
				template: "spec-kit",
				title: "Cart",
			});
			expect(result.isError).toBe(true);
			expect(result.content[0].text).toContain('"spec-kit" is not enabled');
		});
	});

	describe("spec_list", () => {
		it("lists spec files in default spec directory", async () => {
			await setupTools();
			const specsDir = join(tempDir, "specs");
			mkdirSync(specsDir, { recursive: true });
			writeFileSync(join(specsDir, "auth.md"), "# Auth spec");
			writeFileSync(join(specsDir, "plan.md"), "# Plan");
			writeFileSync(join(specsDir, "readme.md"), "# Readme");

			const tool = getTool(mockPi, "spec_list");
			const result = await (tool as any).execute("", {});
			expect(result.details.specs).toContain("auth.md");
			expect(result.details.specs).toContain("plan.md");
			// Anything inside the spec directory is considered a spec artifact
			expect(result.details.specs).toContain("readme.md");
		});

		it("lists files in openspec directory", async () => {
			await setupTools();
			const openspecDir = join(tempDir, "openspec");
			mkdirSync(join(openspecDir, "specs", "auth"), { recursive: true });
			writeFileSync(join(openspecDir, "specs", "auth", "spec.md"), "# Auth");
			writeFileSync(join(openspecDir, "config.yaml"), "name: test");

			const tool = getTool(mockPi, "spec_list");
			const result = await (tool as any).execute("", {
				directory: "openspec",
			});
			expect(result.details.specs).toContain("specs/auth/spec.md");
			expect(result.details.specs).toContain("config.yaml");
		});

		it("returns empty message when no specs found", async () => {
			await setupTools();
			const tool = getTool(mockPi, "spec_list");
			const result = await (tool as any).execute("", {});
			expect(result.content[0].text).toContain("No spec files found");
		});

		it("uses custom directory when provided", async () => {
			await setupTools();
			const customDir = join(tempDir, "custom-specs");
			mkdirSync(customDir, { recursive: true });
			writeFileSync(join(customDir, "api-spec.md"), "# API spec");

			const tool = getTool(mockPi, "spec_list");
			const result = await (tool as any).execute("", {
				directory: "custom-specs",
			});
			expect(result.details.specs).toContain("api-spec.md");
		});
	});

	describe("spec_templates", () => {
		it("lists all available AI-SDD templates", async () => {
			await setupTools();
			const tool = getTool(mockPi, "spec_templates");
			const result = await (tool as any).execute("", {});
			expect(result.content[0].text).toContain("spec-kit");
			expect(result.content[0].text).toContain("openspec");
			expect(result.content[0].text).toContain("kiro");
			expect(result.content[0].text).toContain("constitution");
		});
	});
});
