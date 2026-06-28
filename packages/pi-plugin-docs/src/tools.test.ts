import { execSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock child_process before importing tools
vi.mock("node:child_process", () => ({
	execSync: vi.fn(() => ""),
}));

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

function createTempDocs(dirName: string): string {
	const base = join(tmpdir(), `pi-docs-tools-test-${Date.now()}`);
	const dir = join(base, dirName);
	mkdirSync(dir, { recursive: true });
	return dir;
}

describe("registerDocsTools", () => {
	let mockPi: ExtensionAPI;
	let tempDir: string;

	beforeEach(() => {
		vi.restoreAllMocks();
	});

	afterEach(() => {
		try {
			rmSync(tempDir, { recursive: true, force: true });
		} catch {}
	});

	describe("resolveDocsDir (via docs_review)", () => {
		beforeEach(async () => {
			const root = join(tmpdir(), `pi-docs-resolve-${Date.now()}`);
			tempDir = root;
			mkdirSync(root, { recursive: true });

			mockPi = createMockPi();
			// Dynamic import after setting up cwd
			const { registerDocsTools } = await import("./tools.js");
			registerDocsTools(mockPi, () => tempDir);
		});

		it("finds docs/ directory when present", async () => {
			mkdirSync(join(tempDir, "docs"), { recursive: true });
			writeFileSync(
				join(tempDir, "docs", "readme.md"),
				"# Hello\nThis is a test.",
			);

			const tool = getTool(mockPi, "docs_review");
			const result = await (tool as any).execute("", { docsDir: undefined });
			expect(result.details.report.totalFiles).toBeGreaterThanOrEqual(1);
		});

		it("uses explicit docsDir when provided", async () => {
			const customDir = join(tempDir, "my_docs");
			mkdirSync(customDir, { recursive: true });
			writeFileSync(join(customDir, "guide.md"), "# Guide");

			const tool = getTool(mockPi, "docs_review");
			const result = await (tool as any).execute("", { docsDir: customDir });
			expect(result.details.report.totalFiles).toBeGreaterThanOrEqual(1);
		});

		it("outputs JSON format when requested", async () => {
			mkdirSync(join(tempDir, "docs"), { recursive: true });
			writeFileSync(join(tempDir, "docs", "api.md"), "# API\nRef docs.");

			const tool = getTool(mockPi, "docs_review");
			const result = await (tool as any).execute("", { format: "json" });

			// JSON should be parseable
			const parsed = JSON.parse(result.content[0].text);
			expect(parsed.score).toBeDefined();
			expect(parsed.totalFiles).toBeGreaterThanOrEqual(1);
		});
	});

	describe("docs_update", () => {
		it("returns update analysis with branch name", async () => {
			tempDir = createTempDocs("");
			const root = tempDir;
			mkdirSync(join(tempDir, "docs"), { recursive: true });
			writeFileSync(join(tempDir, "docs", "readme.md"), "# Readme");

			vi.mocked(execSync).mockImplementation((cmd: string) => {
				if (cmd.includes("jj")) return "A\tfile\nM\tapi.ts\nD\told.md";
				return "file changed";
			});
			vi.resetModules();

			mockPi = createMockPi();
			const { registerDocsTools } = await import("./tools.js");
			registerDocsTools(mockPi, () => root);

			const tool = getTool(mockPi, "docs_update");
			const result = await (tool as any).execute("", { branch: "main" });
			expect(result.content[0].text).toContain("Documentation Update Analysis");
			expect(result.content[0].text).toContain("**Branch:** main");
		});

		it("detects API changes", async () => {
			tempDir = createTempDocs("");
			const root = tempDir;
			mkdirSync(join(root, "docs"), { recursive: true });

			vi.mocked(execSync).mockReturnValue(
				"added controller/api-handler.ts\nmodified route-config.js",
			);
			vi.resetModules();

			mockPi = createMockPi();
			const { registerDocsTools } = await import("./tools.js");
			registerDocsTools(mockPi, () => root);

			const tool = getTool(mockPi, "docs_update");
			const result = await (tool as any).execute("", { branch: "feature" });
			expect(result.content[0].text).toContain("API Changes Detected");
		});

		it("detects new files changes", async () => {
			tempDir = createTempDocs("");
			const root = tempDir;
			mkdirSync(join(root, "docs"), { recursive: true });

			vi.mocked(execSync).mockReturnValue(
				"A\tnew-feature.ts\nadded new-module.js",
			);
			vi.resetModules();

			mockPi = createMockPi();
			const { registerDocsTools } = await import("./tools.js");
			registerDocsTools(mockPi, () => root);

			const tool = getTool(mockPi, "docs_update");
			const result = await (tool as any).execute("", { branch: "feature" });
			expect(result.content[0].text).toContain("New Features Detected");
		});
	});

	describe("docs_reorganize", () => {
		it("returns a reorganization plan in dry-run mode", async () => {
			tempDir = createTempDocs("");
			const docsDir = join(tempDir, "manual");
			mkdirSync(docsDir, { recursive: true });
			writeFileSync(
				join(docsDir, "getting-started.md"),
				"# Getting Started\nFollow these steps to learn.",
			);

			vi.resetModules();
			mockPi = createMockPi();
			const { registerDocsTools } = await import("./tools.js");
			registerDocsTools(mockPi, () => tempDir);

			const tool = getTool(mockPi, "docs_reorganize");
			const result = await (tool as any).execute("", { docsDir, dryRun: true });
			expect(result.content[0].text).toContain("DRY RUN");
			expect(result.details.applied).toBe(false);
		});

		it("returns plan for already-structured docs", async () => {
			tempDir = createTempDocs("");
			const docsDir = join(tempDir, "docs");
			mkdirSync(join(docsDir, "tutorials"), { recursive: true });
			mkdirSync(join(docsDir, "how-to"), { recursive: true });
			mkdirSync(join(docsDir, "reference"), { recursive: true });
			mkdirSync(join(docsDir, "explanation"), { recursive: true });

			vi.resetModules();
			mockPi = createMockPi();
			const { registerDocsTools } = await import("./tools.js");
			registerDocsTools(mockPi, () => tempDir);

			const tool = getTool(mockPi, "docs_reorganize");
			const result = await (tool as any).execute("", { docsDir });
			expect(result.content[0].text).toContain("DRY RUN");
		});
	});
});
