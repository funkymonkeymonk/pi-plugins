import { EventEmitter } from "node:events";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	DevenvError,
	devenvInfo,
	devenvTasksList,
	devenvTasksRun,
	devenvUp,
	isDevenvProject,
} from "./devenv.js";

vi.mock("node:child_process", () => {
	return {
		spawn: vi.fn(),
	};
});

vi.mock("node:fs/promises", async (importOriginal) => {
	const actual = (await importOriginal()) as typeof import("node:fs/promises");
	let counter = 0;
	return {
		...actual,
		mkdtemp: vi.fn(async (prefix: string) => {
			counter += 1;
			return path.join(os.tmpdir(), `devenv-mock-${counter}`);
		}),
		writeFile: vi.fn(async () => {}),
		rm: vi.fn(async () => {}),
	};
});

import { spawn } from "node:child_process";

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

describe("devenv", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("DevenvError", () => {
		it("stores all metadata", () => {
			const err = new DevenvError("fail", ["info"], "/cwd", 1, "stderr");
			expect(err.message).toBe("fail");
			expect(err.command).toEqual(["info"]);
			expect(err.cwd).toBe("/cwd");
			expect(err.exitCode).toBe(1);
			expect(err.stderr).toBe("stderr");
		});
	});

	describe("devenvInfo", () => {
		it("returns stdout on success", async () => {
			mockSpawnSuccess("devenv info output");
			const result = await devenvInfo("/project");
			expect(result.exitCode).toBe(0);
			expect(result.stdout).toBe("devenv info output");
			expect(result.outputFilePath).toBeTruthy();
			expect(spawn).toHaveBeenCalledWith(
				"devenv",
				["info"],
				expect.objectContaining({
					cwd: "/project",
					env: expect.objectContaining({ NO_COLOR: "1" }),
				}),
			);
		});

		it("resolves with exit code on failure", async () => {
			mockSpawnError(1, "error");
			const result = await devenvInfo("/project");
			expect(result.exitCode).toBe(1);
			expect(result.stderr).toBe("error");
			expect(result.outputFilePath).toBeTruthy();
		});
	});

	describe("devenvTasksList", () => {
		it("calls devenv tasks list", async () => {
			mockSpawnSuccess("task1\ntask2");
			const result = await devenvTasksList("/project");
			expect(result.exitCode).toBe(0);
			expect(result.stdout).toBe("task1\ntask2");
			expect(result.outputFilePath).toBeTruthy();
			expect(spawn).toHaveBeenCalledWith(
				"devenv",
				["tasks", "list"],
				expect.anything(),
			);
		});
	});

	describe("devenvTasksRun", () => {
		it("resolves with exit code 0 on success", async () => {
			mockSpawnSuccess("ok");
			const result = await devenvTasksRun("/project", "test");
			expect(result.exitCode).toBe(0);
			expect(result.stdout).toBe("ok");
			expect(result.outputFilePath).toBeTruthy();
			expect(spawn).toHaveBeenCalledWith(
				"devenv",
				["tasks", "run", "test"],
				expect.anything(),
			);
		});

		it("captures stdout and stderr on failure without throwing", async () => {
			mockSpawnError(1, "lint error at line 42");
			const result = await devenvTasksRun("/project", "check:lint");
			expect(result.exitCode).toBe(1);
			expect(result.stderr).toBe("lint error at line 42");
			expect(result.outputFilePath).toBeTruthy();
		});

		it("captures stdout even when stderr is empty on failure", async () => {
			vi.mocked(spawn).mockImplementation(() => {
				const stdoutEmitter = new EventEmitter();
				const emitter = new EventEmitter();
				process.nextTick(() => {
					stdoutEmitter.emit("data", Buffer.from("built 3 packages"));
					(emitter as any).emit("close", 2);
				});
				return Object.assign(emitter, {
					stdout: stdoutEmitter,
					stderr: new EventEmitter(),
					stdin: { write: vi.fn(), end: vi.fn() },
				}) as any;
			});
			const result = await devenvTasksRun("/project", "check:test");
			expect(result.exitCode).toBe(2);
			expect(result.stdout).toBe("built 3 packages");
			expect(result.stderr).toBe("");
			expect(result.outputFilePath).toBeTruthy();
		});
	});

	describe("devenvUp", () => {
		it("passes detached flag", async () => {
			mockSpawnSuccess("up");
			const result = await devenvUp("/project", true);
			expect(result.exitCode).toBe(0);
			expect(spawn).toHaveBeenCalledWith(
				"devenv",
				["up", "-d"],
				expect.anything(),
			);
		});
	});

	describe("isDevenvProject", () => {
		it("returns true when devenv info succeeds", async () => {
			mockSpawnSuccess("info");
			expect(await isDevenvProject("/project")).toBe(true);
		});

		it("returns false when devenv info fails", async () => {
			mockSpawnError(1);
			expect(await isDevenvProject("/project")).toBe(false);
		});

		it("returns false when devenv is not found", async () => {
			mockSpawnENOENT();
			expect(await isDevenvProject("/project")).toBe(false);
		});
	});
});
