import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionCheckpoint, VcsSnapshot } from "./types.js";

function createMockPi(): ExtensionAPI {
	const commands: Array<Record<string, unknown>> = [];
	return {
		registerCommand: vi.fn((name, def) => commands.push({ name, ...def })),
	} as unknown as ExtensionAPI;
}

function getCommand(mockPi: ExtensionAPI, name: string) {
	const call = (
		mockPi.registerCommand as ReturnType<typeof vi.fn>
	).mock.calls.find((c) => c[0] === name);
	return call?.[1] as
		| { handler?: (...args: unknown[]) => unknown; description?: string }
		| undefined;
}

const mockSnapshot: VcsSnapshot = {
	type: "git",
	cwd: "/repo",
	revision: "abc123def456",
	description: "test commit",
	bookmarks: ["main"],
	timestamp: 1234567890,
};

function makeCheckpoint(
	label?: string,
	entryId = "entry-1",
): SessionCheckpoint {
	return {
		entryId,
		snapshot: mockSnapshot,
		label,
	};
}

describe("registerCommands", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.restoreAllMocks();
	});

	describe("vcs-log", () => {
		it("prints checkpoints in non-UI mode", async () => {
			const mockPi = createMockPi();
			const checkpoints = [makeCheckpoint("before-refactor")];

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision: vi.fn(),
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => checkpoints,
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-log");
			const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
			await cmd?.handler?.("", { hasUI: false });
			expect(consoleSpy).toHaveBeenCalledWith(
				expect.stringContaining("before-refactor"),
			);
			expect(consoleSpy).toHaveBeenCalledWith(
				expect.stringContaining("abc123"),
			);
			consoleSpy.mockRestore();
		});

		it("prints message when no checkpoints in non-UI mode", async () => {
			const mockPi = createMockPi();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision: vi.fn(),
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-log");
			const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
			await cmd?.handler?.("", { hasUI: false });
			expect(consoleSpy).toHaveBeenCalledWith(
				"No VCS checkpoints captured yet.",
			);
			consoleSpy.mockRestore();
		});
	});

	describe("vcs-fork", () => {
		it("shows error when no VCS detected", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => false,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision: vi.fn(),
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-fork");
			await cmd?.handler?.("", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(notify).toHaveBeenCalledWith(
				"No VCS detected in current directory",
				"error",
			);
		});

		it("shows warning when no checkpoints exist", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision: vi.fn(),
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-fork");
			await cmd?.handler?.("", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(notify).toHaveBeenCalledWith(
				"No checkpoints to fork from. Use vcs_checkpoint first.",
				"warning",
			);
		});

		it("creates fork with explicit name and label", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();
			const createFork = vi.fn().mockResolvedValue({
				type: "git-branch",
				name: "feature-x",
				fromRevision: "abc123def456",
			});

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork,
				restoreRevision: vi.fn(),
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [makeCheckpoint("before")],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-fork");
			await cmd?.handler?.("feature-x --from before", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(createFork).toHaveBeenCalledWith(
				"/repo",
				"abc123def456",
				"feature-x",
			);
			expect(notify).toHaveBeenCalledWith(
				"Created git-branch: feature-x from abc123de",
				"info",
			);
		});
	});

	describe("vcs-restore", () => {
		it("shows error when no VCS detected", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => false,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision: vi.fn(),
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-restore");
			await cmd?.handler?.("", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(notify).toHaveBeenCalledWith("No VCS detected", "error");
		});

		it("restores by label directly", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();
			const restoreRevision = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision,
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [makeCheckpoint("before")],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-restore");
			await cmd?.handler?.("before", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(restoreRevision).toHaveBeenCalledWith("/repo", "abc123def456");
			expect(notify).toHaveBeenCalledWith("Restored to abc123de", "info");
		});

		it("restores by revision prefix directly", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();
			const restoreRevision = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision,
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [makeCheckpoint()],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-restore");
			await cmd?.handler?.("abc123", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(restoreRevision).toHaveBeenCalledWith("/repo", "abc123def456");
			expect(notify).toHaveBeenCalledWith("Restored to abc123de", "info");
		});

		it("shows error when checkpoint not found", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision: vi.fn(),
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [makeCheckpoint("before")],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-restore");
			await cmd?.handler?.("nonexistent", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(notify).toHaveBeenCalledWith(
				"Checkpoint not found: nonexistent",
				"error",
			);
		});

		it("shows error when restoreRevision throws", async () => {
			const mockPi = createMockPi();
			const notify = vi.fn();
			const restoreRevision = vi.fn().mockImplementation(() => {
				throw new Error("merge conflict");
			});

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				formatSnapshot: () => "git:abc123",
				createFork: vi.fn(),
				restoreRevision,
			}));

			const { registerCommands } = await import("./commands.js");
			registerCommands(
				mockPi,
				() => "/repo",
				() => [makeCheckpoint("before")],
				vi.fn(),
			);

			const cmd = getCommand(mockPi, "vcs-restore");
			await cmd?.handler?.("before", {
				hasUI: true,
				ui: { notify, custom: vi.fn() },
			});
			expect(notify).toHaveBeenCalledWith("merge conflict", "error");
		});
	});
});
