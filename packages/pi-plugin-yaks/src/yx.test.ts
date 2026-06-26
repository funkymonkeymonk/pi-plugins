import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getGitRemoteName, isYaksRepo, YxError, yxList, yxShow } from "./yx.js";

// Mock child_process
vi.mock("node:child_process", () => {
	return {
		spawn: vi.fn(),
		execSync: vi.fn(),
	};
});

import { execSync, spawn } from "node:child_process";

function mockSpawnSuccess(stdout: string) {
	return vi.mocked(spawn).mockImplementation(() => {
		const stdoutEmitter = new EventEmitter();
		const emitter = new EventEmitter();
		process.nextTick(() => {
			stdoutEmitter.emit("data", Buffer.from(stdout));
			(emitter as any).emit("close", 0);
		});
		return Object.assign(emitter, {
			stdout: stdoutEmitter,
			stderr: new EventEmitter(),
			stdin: { write: vi.fn(), end: vi.fn() },
		}) as any;
	});
}

function mockSpawnError(code: number, stderr = "") {
	return vi.mocked(spawn).mockImplementation(() => {
		const stderrEmitter = new EventEmitter();
		const emitter = new EventEmitter();
		process.nextTick(() => {
			if (stderr) stderrEmitter.emit("data", Buffer.from(stderr));
			(emitter as any).emit("close", code);
		});
		return Object.assign(emitter, {
			stdout: new EventEmitter(),
			stderr: stderrEmitter,
			stdin: { write: vi.fn(), end: vi.fn() },
		}) as any;
	});
}

function mockSpawnENOENT() {
	return vi.mocked(spawn).mockImplementation(() => {
		const emitter = new EventEmitter();
		process.nextTick(() => {
			(emitter as any).emit(
				"error",
				Object.assign(new Error("ENOENT"), { code: "ENOENT" }),
			);
		});
		return Object.assign(emitter, {
			stdout: new EventEmitter(),
			stderr: new EventEmitter(),
			stdin: { write: vi.fn(), end: vi.fn() },
		}) as any;
	});
}

describe("yx", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("YxError", () => {
		it("stores all metadata", () => {
			const err = new YxError("boom", ["ls"], "/cwd", 1, "stderr");
			expect(err.message).toBe("boom");
			expect(err.command).toEqual(["ls"]);
			expect(err.cwd).toBe("/cwd");
			expect(err.exitCode).toBe(1);
			expect(err.stderr).toBe("stderr");
		});
	});

	describe("yxList", () => {
		it("parses JSON output", async () => {
			mockSpawnSuccess('[{"id":"1","name":"A","state":"todo"}]');
			const result = await yxList("/repo");
			expect(result).toEqual([{ id: "1", name: "A", state: "todo" }]);
			expect(spawn).toHaveBeenCalledWith(
				"yx",
				["ls", "--format", "json"],
				expect.objectContaining({
					cwd: "/repo",
					env: expect.objectContaining({ NO_COLOR: "1" }),
				}),
			);
		});

		it("passes filter when provided", async () => {
			mockSpawnSuccess("[]");
			await yxList("/repo", "done");
			expect(spawn).toHaveBeenCalledWith(
				"yx",
				["ls", "--format", "json", "--only", "done"],
				expect.anything(),
			);
		});

		it("returns empty array on empty output", async () => {
			mockSpawnSuccess("");
			const result = await yxList("/repo");
			expect(result).toEqual([]);
		});

		it("throws YxError on non-zero exit", async () => {
			mockSpawnError(1, "some error");
			await expect(yxList("/repo")).rejects.toBeInstanceOf(YxError);
		});

		it("throws YxError when yx is not found", async () => {
			mockSpawnENOENT();
			await expect(yxList("/repo")).rejects.toBeInstanceOf(YxError);
		});
	});

	describe("yxShow", () => {
		it("returns parsed yak", async () => {
			mockSpawnSuccess('{"id":"1","name":"A","state":"wip"}');
			const result = await yxShow("/repo", "A");
			expect(result).toEqual({ id: "1", name: "A", state: "wip" });
		});
	});

	describe("isYaksRepo", () => {
		it("returns true when yx ls succeeds", async () => {
			mockSpawnSuccess("[]");
			expect(await isYaksRepo("/repo")).toBe(true);
		});

		it("returns false when yx ls fails", async () => {
			mockSpawnError(1);
			expect(await isYaksRepo("/repo")).toBe(false);
		});
	});

	describe("getGitRemoteName", () => {
		it("extracts owner/repo from https URL", () => {
			vi.mocked(execSync).mockReturnValue(
				"https://github.com/owner/repo.git\n",
			);
			expect(getGitRemoteName("/repo")).toBe("owner/repo");
		});

		it("extracts owner/repo from ssh URL", () => {
			vi.mocked(execSync).mockReturnValue("git@github.com:owner/repo.git\n");
			expect(getGitRemoteName("/repo")).toBe("owner/repo");
		});

		it("falls back to directory name on git error", () => {
			vi.mocked(execSync).mockImplementation(() => {
				throw new Error("no remote");
			});
			expect(getGitRemoteName("/path/to/myrepo")).toBe("myrepo");
		});

		it("falls back to full cwd when no path separators", () => {
			vi.mocked(execSync).mockImplementation(() => {
				throw new Error("no remote");
			});
			expect(getGitRemoteName("myrepo")).toBe("myrepo");
		});
	});
});
