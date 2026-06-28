import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VcsSnapshot } from "./types.js";

function createMockPi(): ExtensionAPI {
	const tools: Array<Record<string, unknown>> = [];
	return {
		registerTool: vi.fn((t) => tools.push(t)),
	} as unknown as ExtensionAPI;
}

type ToolWithRender = Record<string, unknown> & {
	renderResult?: (
		result: unknown,
		flags: Record<string, boolean>,
		theme: Record<string, unknown>,
		ctx: unknown,
	) => { text: string };
};

function getTool(mockPi: ExtensionAPI, name: string) {
	const call = (
		mockPi.registerTool as ReturnType<typeof vi.fn>
	).mock.calls.find((c) => c[0].name === name);
	return call?.[0] as ToolWithRender | undefined;
}

const mockSnapshot: VcsSnapshot = {
	type: "git",
	cwd: "/repo",
	revision: "abc123def456",
	description: "test commit",
	bookmarks: ["main"],
	timestamp: 1234567890,
};

describe("registerTools", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.restoreAllMocks();
	});

	describe("vcs_checkpoint", () => {
		it("returns error when no VCS detected", async () => {
			const mockPi = createMockPi();
			const appendCheckpoint = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => false,
				captureSnapshot: vi.fn(),
				formatSnapshot: vi.fn(),
			}));

			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", appendCheckpoint);

			const tool = getTool(mockPi, "vcs_checkpoint");
			const result = await (tool as any).execute(
				"",
				{ label: "test" },
				null,
				null,
				{
					sessionManager: { getLeafId: () => "entry-1" },
				},
			);

			expect(result.content[0].text).toContain("No VCS detected");
			expect(result.details.error).toBe("no vcs");
			expect(appendCheckpoint).not.toHaveBeenCalled();
		});

		it("returns error when no active session entry", async () => {
			const mockPi = createMockPi();
			const appendCheckpoint = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				captureSnapshot: () => mockSnapshot,
				formatSnapshot: () => "git:abc123 (main)",
			}));

			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", appendCheckpoint);

			const tool = getTool(mockPi, "vcs_checkpoint");
			const result = await (tool as any).execute(
				"",
				{ label: "test" },
				null,
				null,
				{
					sessionManager: { getLeafId: () => null },
				},
			);

			expect(result.content[0].text).toContain("No active session entry");
			expect(result.details.error).toBe("no leaf");
			expect(appendCheckpoint).not.toHaveBeenCalled();
		});

		it("creates checkpoint successfully", async () => {
			const mockPi = createMockPi();
			const appendCheckpoint = vi.fn();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				captureSnapshot: () => mockSnapshot,
				formatSnapshot: () => "git:abc123 (main)",
			}));

			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", appendCheckpoint);

			const tool = getTool(mockPi, "vcs_checkpoint");
			const result = await (tool as any).execute(
				"",
				{ label: "before-refactor" },
				null,
				null,
				{
					sessionManager: { getLeafId: () => "entry-1" },
				},
			);

			expect(result.content[0].text).toContain('Checkpoint "before-refactor"');
			expect(result.details.checkpoint).toEqual({
				entryId: "entry-1",
				snapshot: mockSnapshot,
				label: "before-refactor",
			});
			expect(appendCheckpoint).toHaveBeenCalledWith({
				entryId: "entry-1",
				snapshot: mockSnapshot,
				label: "before-refactor",
			});
		});

		it("renderResult shows error for failed checkpoint", async () => {
			const mockPi = createMockPi();
			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", vi.fn());

			const tool = getTool(mockPi, "vcs_checkpoint");
			const rendered = tool?.renderResult?.(
				{ details: { error: "no vcs" } },
				{ expanded: false },
				{
					fg: (color: string, text: string) => text,
				},
				null,
			);
			expect(rendered?.text).toContain("Checkpoint failed:");
		});

		it("renderResult shows success for checkpoint", async () => {
			const mockPi = createMockPi();
			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", vi.fn());

			const tool = getTool(mockPi, "vcs_checkpoint");
			const result = await (tool as any).execute(
				"",
				{ label: "test" },
				null,
				null,
				{
					sessionManager: { getLeafId: () => "entry-1" },
				},
			);

			const rendered = tool?.renderResult?.(
				result,
				{ expanded: false },
				{
					fg: (color: string, text: string) => text,
				},
				null,
			);
			expect(rendered?.text).toContain("✓ Checkpoint:");
		});
	});

	describe("vcs_state", () => {
		it("returns error when no VCS detected", async () => {
			const mockPi = createMockPi();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => false,
				captureSnapshot: vi.fn(),
				formatSnapshot: vi.fn(),
			}));

			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", vi.fn());

			const tool = getTool(mockPi, "vcs_state");
			const result = await (tool as any).execute("", {}, null, null, {});

			expect(result.content[0].text).toContain("No VCS detected");
			expect(result.details.error).toBe("no vcs");
		});

		it("returns snapshot when VCS detected", async () => {
			const mockPi = createMockPi();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				captureSnapshot: () => mockSnapshot,
				formatSnapshot: () => "git:abc123 (main)",
			}));

			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", vi.fn());

			const tool = getTool(mockPi, "vcs_state");
			const result = await (tool as any).execute("", {}, null, null, {});

			expect(result.content[0].text).toBe("git:abc123 (main)");
			expect(result.details.snapshot).toEqual(mockSnapshot);
		});

		it("renderResult shows 'No VCS' for error", async () => {
			const mockPi = createMockPi();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => false,
				captureSnapshot: vi.fn(),
				formatSnapshot: vi.fn(),
			}));

			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", vi.fn());

			const tool = getTool(mockPi, "vcs_state");
			const result = await (tool as any).execute("", {}, null, null, {});
			const rendered = tool?.renderResult?.(
				result,
				{ expanded: false },
				{
					fg: (color: string, text: string) => text,
				},
				null,
			);
			expect(rendered?.text).toContain("No VCS");
		});

		it("renderResult shows snapshot info", async () => {
			const mockPi = createMockPi();

			vi.doMock("./vcs.js", () => ({
				hasVcs: () => true,
				captureSnapshot: () => mockSnapshot,
				formatSnapshot: () => "git:abc123 (main)",
			}));

			const { registerTools } = await import("./tools.js");
			registerTools(mockPi, () => "/repo", vi.fn());

			const tool = getTool(mockPi, "vcs_state");
			const result = await (tool as any).execute("", {}, null, null, {});
			const rendered = tool?.renderResult?.(
				result,
				{ expanded: false },
				{
					fg: (color: string, text: string) => text,
				},
				null,
			);
			expect(rendered?.text).toContain("git:");
			expect(rendered?.text).toContain("abc123");
			expect(rendered?.text).toContain("main");
		});
	});
});
