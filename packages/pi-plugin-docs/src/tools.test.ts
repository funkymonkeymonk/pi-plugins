import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveDocsDir } from "./tools.js";

function createTempDir(): string {
	return mkdtempSync(join(tmpdir(), "pi-docs-tools-test-"));
}

describe("docs tools", () => {
	let tempDir: string;

	beforeEach(() => {
		tempDir = createTempDir();
	});

	afterEach(() => {
		rmSync(tempDir, { recursive: true, force: true });
	});

	describe("resolveDocsDir", () => {
		it("returns explicit docsDir when provided", () => {
			expect(resolveDocsDir("/cwd", "/explicit/docs")).toBe("/explicit/docs");
		});

		it("finds docs/ subdirectory", () => {
			mkdirSync(join(tempDir, "docs"));
			expect(resolveDocsDir(tempDir)).toBe(join(tempDir, "docs"));
		});

		it("finds doc/ subdirectory", () => {
			mkdirSync(join(tempDir, "doc"));
			expect(resolveDocsDir(tempDir)).toBe(join(tempDir, "doc"));
		});

		it("prefers docs/ over doc/", () => {
			mkdirSync(join(tempDir, "docs"));
			mkdirSync(join(tempDir, "doc"));
			expect(resolveDocsDir(tempDir)).toBe(join(tempDir, "docs"));
		});

		it("falls back to cwd when no docs dir exists", () => {
			expect(resolveDocsDir(tempDir)).toBe(tempDir);
		});
	});
});
