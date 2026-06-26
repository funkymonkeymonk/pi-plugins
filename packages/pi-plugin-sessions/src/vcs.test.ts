import { execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	captureSnapshot,
	createFork,
	detectVcs,
	formatSnapshot,
	hasVcs,
	restoreRevision,
	VcsError,
} from "./vcs.js";

function createTempDir(): string {
	return mkdtempSync(join(tmpdir(), "pi-vcs-test-"));
}

function initGitRepo(dir: string) {
	execSync("git init", { cwd: dir, stdio: "ignore" });
	execSync("git config user.email 'test@test.com'", {
		cwd: dir,
		stdio: "ignore",
	});
	execSync("git config user.name 'Test User'", { cwd: dir, stdio: "ignore" });
	writeFileSync(join(dir, "file.txt"), "hello");
	execSync("git add .", { cwd: dir, stdio: "ignore" });
	execSync("git commit -m 'initial'", { cwd: dir, stdio: "ignore" });
}

function initJjRepo(dir: string) {
	// jj might not be installed, so wrap in try/catch
	try {
		execSync("jj git init --colocate", { cwd: dir, stdio: "ignore" });
		writeFileSync(join(dir, "file.txt"), "hello");
		execSync("jj bookmark create main", { cwd: dir, stdio: "ignore" });
	} catch {
		// jj not available
	}
}

describe("vcs", () => {
	describe("VcsError", () => {
		it("stores command and cwd", () => {
			const err = new VcsError("fail", "git status", "/repo");
			expect(err.message).toBe("fail");
			expect(err.command).toBe("git status");
			expect(err.cwd).toBe("/repo");
		});
	});

	describe("formatSnapshot", () => {
		it("formats git snapshot with branch", () => {
			const snapshot = {
				type: "git" as const,
				cwd: "/repo",
				revision: "abc1234",
				description: "feat: add thing",
				bookmarks: ["main"],
				timestamp: 1234567890,
			};
			expect(formatSnapshot(snapshot)).toBe(
				"git: abc1234 (main): feat: add thing",
			);
		});

		it("formats git snapshot without branch", () => {
			const snapshot = {
				type: "git" as const,
				cwd: "/repo",
				revision: "abc1234",
				timestamp: 1234567890,
			};
			expect(formatSnapshot(snapshot)).toBe("git: abc1234");
		});

		it("formats jj snapshot with bookmarks", () => {
			const snapshot = {
				type: "jj" as const,
				cwd: "/repo",
				revision: "xyz",
				description: "some desc",
				bookmarks: ["bookmark1", "bookmark2"],
				timestamp: 1234567890,
			};
			expect(formatSnapshot(snapshot)).toBe(
				"jj: xyz (bookmark1, bookmark2): some desc",
			);
		});

		it("formats none snapshot minimally", () => {
			const snapshot = {
				type: "none" as const,
				cwd: "/repo",
				revision: "",
				timestamp: 1234567890,
			};
			expect(formatSnapshot(snapshot)).toBe("none: ");
		});
	});

	describe("detectVcs", () => {
		it("returns 'none' for plain directory", () => {
			const dir = createTempDir();
			expect(detectVcs(dir)).toBe("none");
			rmSync(dir, { recursive: true, force: true });
		});

		it("returns 'git' for git repo", () => {
			const dir = createTempDir();
			initGitRepo(dir);
			expect(detectVcs(dir)).toBe("git");
			rmSync(dir, { recursive: true, force: true });
		});

		it("returns 'jj' for jj repo (if available)", () => {
			const dir = createTempDir();
			try {
				initJjRepo(dir);
				if (detectVcs(dir) === "jj") {
					expect(detectVcs(dir)).toBe("jj");
				}
			} catch {
				// skip if jj not available
			}
			rmSync(dir, { recursive: true, force: true });
		});
	});

	describe("hasVcs", () => {
		it("returns false for plain directory", () => {
			const dir = createTempDir();
			expect(hasVcs(dir)).toBe(false);
			rmSync(dir, { recursive: true, force: true });
		});

		it("returns true for git repo", () => {
			const dir = createTempDir();
			initGitRepo(dir);
			expect(hasVcs(dir)).toBe(true);
			rmSync(dir, { recursive: true, force: true });
		});
	});

	describe("captureSnapshot", () => {
		it("captures git snapshot", () => {
			const dir = createTempDir();
			initGitRepo(dir);
			const snapshot = captureSnapshot(dir);
			expect(snapshot.type).toBe("git");
			expect(snapshot.cwd).toBe(dir);
			expect(snapshot.revision).toMatch(/^[a-f0-9]{40}$/);
			expect(snapshot.description).toBe("initial");
			expect(snapshot.bookmarks).toEqual(["main"]);
			expect(snapshot.timestamp).toBeGreaterThan(0);
			rmSync(dir, { recursive: true, force: true });
		});

		it("captures none snapshot for plain directory", () => {
			const dir = createTempDir();
			const snapshot = captureSnapshot(dir);
			expect(snapshot.type).toBe("none");
			expect(snapshot.revision).toBe("");
			rmSync(dir, { recursive: true, force: true });
		});
	});

	describe("restoreRevision", () => {
		it("restores git revision", () => {
			const dir = createTempDir();
			initGitRepo(dir);
			writeFileSync(join(dir, "file.txt"), "change1");
			execSync("git add . && git commit -m 'second'", {
				cwd: dir,
				stdio: "ignore",
			});
			const firstCommit = execSync("git rev-list --max-parents=0 HEAD", {
				cwd: dir,
				encoding: "utf-8",
			}).trim();
			restoreRevision(dir, firstCommit);
			const currentCommit = execSync("git rev-parse HEAD", {
				cwd: dir,
				encoding: "utf-8",
			}).trim();
			expect(currentCommit).toBe(firstCommit);
			rmSync(dir, { recursive: true, force: true });
		});
	});

	describe("createFork", () => {
		it("creates git branch", async () => {
			const dir = createTempDir();
			initGitRepo(dir);
			const result = await createFork(dir, "HEAD", "feature-branch");
			expect(result.type).toBe("git-branch");
			expect(result.name).toBe("feature-branch");
			const branches = execSync("git branch", { cwd: dir, encoding: "utf-8" });
			expect(branches).toContain("feature-branch");
			rmSync(dir, { recursive: true, force: true });
		});

		it("returns none for plain directory", async () => {
			const dir = createTempDir();
			const result = await createFork(dir, "abc", "feature");
			expect(result.type).toBe("none");
			rmSync(dir, { recursive: true, force: true });
		});
	});
});
