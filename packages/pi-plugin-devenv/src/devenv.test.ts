import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	DevenvError,
	devenvInfo,
	devenvTasksList,
	devenvTasksRun,
	isDevenvProject,
} from "./devenv.js";

vi.mock("node:child_process", () => {
	return {
		spawn: vi.fn(),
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
			expect(result).toBe("devenv info output");
			expect(spawn).toHaveBeenCalledWith(
				"devenv",
				["info"],
				expect.objectContaining({
					cwd: "/project",
					env: expect.objectContaining({ NO_COLOR: "1" }),
				}),
			);
		});

		it("throws DevenvError on failure", async () => {
			mockSpawnError(1, "error");
			await expect(devenvInfo("/project")).rejects.toBeInstanceOf(DevenvError);
		});
	});

	describe("devenvTasksList", () => {
		it("calls devenv tasks list", async () => {
			mockSpawnSuccess("task1\ntask2");
			const result = await devenvTasksList("/project");
			expect(result).toBe("task1\ntask2");
			expect(spawn).toHaveBeenCalledWith(
				"devenv",
				["tasks", "list"],
				expect.anything(),
			);
		});
	});

	describe("devenvTasksRun", () => {
		it("calls devenv tasks run with task name", async () => {
			mockSpawnSuccess("ok");
			await devenvTasksRun("/project", "test");
			expect(spawn).toHaveBeenCalledWith(
				"devenv",
				["tasks", "run", "test"],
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
