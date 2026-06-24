import { describe, it, expect } from "vitest";
import { formatYakTree, formatYakJson, formatYakDetail, resolveRepo } from "./tools.js";
import type { YakNode } from "./types.js";

describe("tools formatting", () => {
	describe("resolveRepo", () => {
		it("returns repo path when provided", () => {
			expect(resolveRepo("/some/repo", "/cwd")).toBe("/some/repo");
		});

		it("falls back to cwd when repo is undefined", () => {
			expect(resolveRepo(undefined, "/cwd")).toBe("/cwd");
		});

		it("falls back to cwd when repo is empty string", () => {
			expect(resolveRepo("", "/cwd")).toBe("/cwd");
		});
	});

	describe("formatYakTree", () => {
		it("returns empty string for empty array", () => {
			expect(formatYakTree([])).toBe("");
		});

		it("formats a single yak without children", () => {
			const yaks: YakNode[] = [
				{ id: "1", name: "Test Yak", state: "todo", children: [] },
			];
			expect(formatYakTree(yaks)).toBe("○ Test Yak");
		});

		it("uses correct state symbols", () => {
			const yaks: YakNode[] = [
				{ id: "1", name: "Done", state: "done" },
				{ id: "2", name: "Wip", state: "wip" },
				{ id: "3", name: "Blocked", state: "blocked" },
				{ id: "4", name: "Todo", state: "todo" },
			];
			const result = formatYakTree(yaks);
			expect(result).toContain("✓ Done");
			expect(result).toContain("● Wip");
			expect(result).toContain("⏸ Blocked");
			expect(result).toContain("○ Todo");
		});

		it("indents children", () => {
			const yaks: YakNode[] = [
				{
					id: "1",
					name: "Parent",
					state: "todo",
					children: [
						{ id: "2", name: "Child", state: "done" },
					],
				},
			];
			const result = formatYakTree(yaks);
			expect(result).toContain("○ Parent");
			expect(result).toContain("  ✓ Child");
		});

		it("handles nested children", () => {
			const yaks: YakNode[] = [
				{
					id: "1",
					name: "Grandparent",
					state: "todo",
					children: [
						{
							id: "2",
							name: "Parent",
							state: "wip",
							children: [
								{ id: "3", name: "Child", state: "done" },
							],
						},
					],
				},
			];
			const result = formatYakTree(yaks);
			expect(result).toContain("○ Grandparent");
			expect(result).toContain("  ● Parent");
			expect(result).toContain("    ✓ Child");
		});
	});

	describe("formatYakJson", () => {
		it("returns pretty-printed JSON", () => {
			const yaks: YakNode[] = [{ id: "1", name: "Test", state: "todo" }];
			const result = formatYakJson(yaks);
			expect(JSON.parse(result)).toEqual(yaks);
			expect(result).toContain("\n");
		});
	});

	describe("formatYakDetail", () => {
		it("shows basic info for a minimal yak", () => {
			const yak: YakNode = { id: "abc", name: "My Yak", state: "wip" };
			const result = formatYakDetail(yak);
			expect(result).toContain("Name: My Yak");
			expect(result).toContain("ID: abc");
			expect(result).toContain("State: wip");
		});

		it("includes context when present", () => {
			const yak: YakNode = {
				id: "1",
				name: "Yak",
				state: "todo",
				context: "Some context here",
			};
			const result = formatYakDetail(yak);
			expect(result).toContain("Context:\nSome context here");
		});

		it("includes tags when present", () => {
			const yak: YakNode = {
				id: "1",
				name: "Yak",
				state: "todo",
				tags: ["blocked", "urgent"],
			};
			const result = formatYakDetail(yak);
			expect(result).toContain("Tags: blocked, urgent");
		});

		it("includes fields when present", () => {
			const yak: YakNode = {
				id: "1",
				name: "Yak",
				state: "todo",
				fields: { progress: "50%" },
			};
			const result = formatYakDetail(yak);
			expect(result).toContain('Fields: {"progress":"50%"}');
		});

		it("includes children tree when present", () => {
			const yak: YakNode = {
				id: "1",
				name: "Parent",
				state: "todo",
				children: [{ id: "2", name: "Child", state: "done" }],
			};
			const result = formatYakDetail(yak);
			expect(result).toContain("Children:");
			expect(result).toContain("✓ Child");
		});
	});
});
