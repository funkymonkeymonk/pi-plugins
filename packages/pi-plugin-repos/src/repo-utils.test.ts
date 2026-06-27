import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	getGitRemoteName,
	getRepoName,
	isGitRepo,
	readDirectory,
	readFilePreview,
} from "./repo-utils.js";

describe("repo-utils", () => {
	let tempDir: string;

	beforeEach(() => {
		tempDir = mkdtempSync(join(tmpdir(), "pi-plugin-repos-test-"));
	});

	afterEach(() => {
		rmSync(tempDir, { recursive: true, force: true });
	});

	describe("isGitRepo", () => {
		it("returns true for a git repo", async () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			expect(await isGitRepo(tempDir)).toBe(true);
		});

		it("returns false for a plain directory", async () => {
			expect(await isGitRepo(tempDir)).toBe(false);
		});
	});

	describe("getGitRemoteName", () => {
		it("extracts name from https origin", () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			execSync("git remote add origin https://github.com/foo/bar.git", {
				cwd: tempDir,
				stdio: "ignore",
			});
			expect(getGitRemoteName(tempDir)).toBe("bar");
		});

		it("extracts name from ssh origin", () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			execSync("git remote add origin git@github.com:foo/baz.git", {
				cwd: tempDir,
				stdio: "ignore",
			});
			expect(getGitRemoteName(tempDir)).toBe("baz");
		});

		it("falls back to basename when no remote", () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			expect(getGitRemoteName(tempDir)).toBe(basename(tempDir));
		});

		it("falls back to basename when not a git repo", () => {
			expect(getGitRemoteName(tempDir)).toBe(basename(tempDir));
		});
	});

	describe("getRepoName", () => {
		it("uses git remote name for git repos", () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			execSync("git remote add origin https://github.com/foo/qux.git", {
				cwd: tempDir,
				stdio: "ignore",
			});
			expect(getRepoName(tempDir, "git")).toBe("qux");
		});

		it("falls back to basename for git repos without remote", () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			expect(getRepoName(tempDir, "git")).toBe(basename(tempDir));
		});

		it("uses basename for plain directories", () => {
			expect(getRepoName(tempDir, "directory")).toBe(basename(tempDir));
		});
	});

	describe("readDirectory", () => {
		it("lists files and directories", async () => {
			mkdirSync(join(tempDir, "alpha"));
			mkdirSync(join(tempDir, "beta"));
			writeFileSync(join(tempDir, "file.txt"), "hello");

			const items = await readDirectory(tempDir, []);
			const names = items.map((i) => i.name).sort();
			expect(names).toEqual(["alpha", "beta", "file.txt"]);
		});

		it("classifies git repos", async () => {
			const repoDir = join(tempDir, "myrepo");
			mkdirSync(repoDir);
			execSync("git init", { cwd: repoDir, stdio: "ignore" });

			const items = await readDirectory(tempDir, []);
			const repo = items.find((i) => i.path === repoDir);
			expect(repo?.type).toBe("git");
			expect(repo?.isGit).toBe(true);
			expect(repo?.name).toContain("myrepo");
			expect(repo?.name).toContain("(git)");
		});

		it("marks registered paths with star", async () => {
			const subDir = join(tempDir, "alpha");
			mkdirSync(subDir);

			const items = await readDirectory(tempDir, [subDir]);
			const item = items.find((i) => i.path === subDir);
			expect(item?.name.startsWith("★ ")).toBe(true);
		});

		it("skips hidden entries", async () => {
			mkdirSync(join(tempDir, ".hidden"));
			writeFileSync(join(tempDir, ".hidden-file"), "x");

			const items = await readDirectory(tempDir, []);
			expect(items.length).toBe(0);
		});

		it("sorts directories before files", async () => {
			writeFileSync(join(tempDir, "a.txt"), "x");
			mkdirSync(join(tempDir, "z-dir"));

			const items = await readDirectory(tempDir, []);
			expect(items[0]?.name).toBe("z-dir");
			expect(items[1]?.name).toBe("a.txt");
		});

		it("returns empty array on error", async () => {
			const items = await readDirectory("/nonexistent/path/12345", []);
			expect(items).toEqual([]);
		});
	});

	describe("readFilePreview", () => {
		it("returns first N lines of a file", async () => {
			const file = join(tempDir, "lines.txt");
			writeFileSync(file, "a\nb\nc\nd\ne");
			const preview = await readFilePreview(file, 3);
			expect(preview).toBe("a\nb\nc");
		});

		it("returns empty string on error", async () => {
			const preview = await readFilePreview("/nonexistent/file");
			expect(preview).toBe("");
		});
	});
});
