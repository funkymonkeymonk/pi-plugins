import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	addRepoToList,
	formatRepoList,
	getRepoCompletions,
	parseRemoveArg,
	removeRepoFromList,
	repoDisplayName,
	resolveAddPath,
} from "./commands-logic.js";
import type { RegisteredRepo } from "./types.js";

describe("commands-logic", () => {
	describe("resolveAddPath", () => {
		it("returns explicit path when provided", () => {
			expect(resolveAddPath("/foo/bar", "/cwd")).toBe("/foo/bar");
		});

		it("falls back to cwd when args are empty", () => {
			expect(resolveAddPath("", "/cwd")).toBe("/cwd");
			expect(resolveAddPath("   ", "/cwd")).toBe("/cwd");
		});
	});

	describe("addRepoToList", () => {
		let tempDir: string;

		beforeEach(() => {
			tempDir = mkdtempSync(join(tmpdir(), "add-repo-list-test-"));
		});

		afterEach(() => {
			rmSync(tempDir, { recursive: true, force: true });
		});

		it("adds a plain directory", async () => {
			const repos: RegisteredRepo[] = [];
			const { repos: next, result } = await addRepoToList(tempDir, repos);
			expect(result.success).toBe(true);
			expect(next.length).toBe(1);
			expect(next[0]?.type).toBe("directory");
		});

		it("detects a git repo", async () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			const repos: RegisteredRepo[] = [];
			const { repos: next, result } = await addRepoToList(tempDir, repos);
			expect(result.success).toBe(true);
			expect(next[0]?.type).toBe("git");
		});

		it("rejects duplicate paths", async () => {
			const repos: RegisteredRepo[] = [
				{ path: tempDir, name: "x", type: "directory" },
			];
			const { repos: next, result } = await addRepoToList(tempDir, repos);
			expect(result.success).toBe(false);
			expect(result.message).toBe("Already in context");
			expect(next).toBe(repos);
		});
	});

	describe("removeRepoFromList", () => {
		const repos: RegisteredRepo[] = [
			{ path: "/a", name: "alpha", type: "git" },
			{ path: "/b", name: "beta", type: "directory" },
		];

		it("removes by name", () => {
			const { repos: next, result } = removeRepoFromList("alpha", repos);
			expect(result.success).toBe(true);
			expect(next.length).toBe(1);
			expect(next[0]?.name).toBe("beta");
		});

		it("removes by absolute path", () => {
			const { repos: next, result } = removeRepoFromList("/b", repos);
			expect(result.success).toBe(true);
			expect(next.length).toBe(1);
			expect(next[0]?.name).toBe("alpha");
		});

		it("returns error when repo not found", () => {
			const { repos: next, result } = removeRepoFromList("missing", repos);
			expect(result.success).toBe(false);
			expect(result.message).toBe("Repo not found");
			expect(next).toBe(repos);
		});
	});

	describe("formatRepoList", () => {
		it("returns helper message when empty", () => {
			expect(formatRepoList([])).toEqual([
				"No active repos. Use /repos or /repos-add",
			]);
		});

		it("formats git and directory repos", () => {
			const repos: RegisteredRepo[] = [
				{ path: "/a", name: "alpha", type: "git" },
				{ path: "/b", name: "beta", type: "directory" },
			];
			const lines = formatRepoList(repos);
			expect(lines[0]).toContain("🐙");
			expect(lines[0]).toContain("alpha");
			expect(lines[0]).toContain("/a");
			expect(lines[1]).toContain("📁");
			expect(lines[1]).toContain("beta");
			expect(lines[1]).toContain("/b");
		});
	});

	describe("getRepoCompletions", () => {
		const repos: RegisteredRepo[] = [
			{ path: "/projects/alpha", name: "alpha", type: "git" },
			{ path: "/projects/beta", name: "beta", type: "directory" },
		];

		it("matches by name prefix", () => {
			const items = getRepoCompletions("a", repos);
			expect(items.length).toBe(1);
			expect(items[0]?.label).toBe("alpha");
		});

		it("matches by path prefix", () => {
			const items = getRepoCompletions("/projects/b", repos);
			expect(items.length).toBe(1);
			expect(items[0]?.label).toBe("beta");
		});

		it("returns empty array when no match", () => {
			const items = getRepoCompletions("z", repos);
			expect(items).toEqual([]);
		});
	});

	describe("parseRemoveArg", () => {
		it("returns trimmed argument", () => {
			expect(parseRemoveArg("alpha")).toBe("alpha");
		});

		it("returns undefined for empty input", () => {
			expect(parseRemoveArg("")).toBeUndefined();
			expect(parseRemoveArg("   ")).toBeUndefined();
		});
	});

	describe("repoDisplayName", () => {
		it("formats name and path", () => {
			const repo: RegisteredRepo = {
				path: "/a",
				name: "alpha",
				type: "git",
			};
			expect(repoDisplayName(repo)).toBe("alpha (/a)");
		});
	});
});
