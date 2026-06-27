import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => {
	return {
		execFile: vi.fn(),
	};
});

import { execFile } from "node:child_process";
import {
	isOpAuthenticated,
	opItemGet,
	opItemList,
	opRead,
	opSignin,
	opVaultList,
} from "./op.js";

function mockExecFile(
	impl: (args: string[]) => { stdout: string; stderr?: string },
) {
	return vi
		.mocked(execFile)
		.mockImplementation((_cmd, args, _opts, callback) => {
			process.nextTick(() => {
				try {
					const result = impl(args as string[]);
					callback?.(null, result.stdout, result.stderr ?? "");
				} catch (err) {
					callback?.(err as any, "", "");
				}
			});
			return undefined as any;
		});
}

describe("op", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe("isOpAuthenticated", () => {
		it("returns true when op account get succeeds", async () => {
			mockExecFile(() => ({ stdout: '{"id":"abc"}' }));
			const result = await isOpAuthenticated();
			expect(result).toBe(true);
			expect(execFile).toHaveBeenCalledWith(
				"op",
				["account", "get", "--format=json"],
				expect.objectContaining({ timeout: 3000 }),
				expect.any(Function),
			);
		});

		it("returns false when op account get fails", async () => {
			mockExecFile(() => {
				throw new Error("not signed in");
			});
			const result = await isOpAuthenticated();
			expect(result).toBe(false);
		});
	});

	describe("opSignin", () => {
		it("returns trimmed stdout", async () => {
			mockExecFile(() => ({ stdout: "token\n" }));
			const result = await opSignin();
			expect(result).toBe("token");
			expect(execFile).toHaveBeenCalledWith(
				"op",
				["signin"],
				expect.anything(),
				expect.any(Function),
			);
		});
	});

	describe("opVaultList", () => {
		it("parses vault list json", async () => {
			mockExecFile(() => ({
				stdout: '[{"id":"v1","name":"Private"}]',
			}));
			const result = await opVaultList();
			expect(result).toEqual([{ id: "v1", name: "Private" }]);
		});
	});

	describe("opItemList", () => {
		it("parses item list json", async () => {
			mockExecFile(() => ({
				stdout: '[{"id":"i1","title":"API Key"}]',
			}));
			const result = await opItemList("Private");
			expect(result).toEqual([{ id: "i1", title: "API Key" }]);
			expect(execFile).toHaveBeenCalledWith(
				"op",
				["item", "list", "--vault", "Private", "--format=json"],
				expect.anything(),
				expect.any(Function),
			);
		});
	});

	describe("opItemGet", () => {
		it("parses item detail json", async () => {
			mockExecFile(() => ({
				stdout:
					'{"id":"i1","title":"API Key","fields":[{"id":"f1","label":"password","type":"CONCEALED"}]}',
			}));
			const result = await opItemGet("Private", "API Key");
			expect(result.title).toBe("API Key");
			expect(result.fields[0].label).toBe("password");
		});
	});

	describe("opRead", () => {
		it("returns trimmed secret value", async () => {
			mockExecFile(() => ({ stdout: "secret-value\n" }));
			const result = await opRead("op://Private/API Key/password");
			expect(result).toBe("secret-value");
			expect(execFile).toHaveBeenCalledWith(
				"op",
				["read", "op://Private/API Key/password"],
				expect.anything(),
				expect.any(Function),
			);
		});
	});
});
