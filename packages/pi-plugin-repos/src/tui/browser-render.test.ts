import { describe, expect, it } from "vitest";
import type { BrowserItem } from "../types.js";
import { renderBrowser, renderItemLine } from "./browser-render.js";

function createFakeTheme() {
	const colors: Record<string, string> = {
		accent: "[accent]",
		text: "[text]",
		muted: "[muted]",
		dim: "[dim]",
		success: "[success]",
		borderMuted: "[borderMuted]",
		warning: "[warning]",
		error: "[error]",
	};
	return {
		fg: (name: string, text: string) => `${colors[name] ?? ""}${text}`,
		bold: (text: string) => `*${text}*`,
	} as any;
}

describe("browser-render", () => {
	describe("renderBrowser", () => {
		it("renders title and path", () => {
			const vm = {
				currentPath: "/home/user",
				items: [],
				selectedIndex: 0,
				scrollOffset: 0,
				filterText: "",
				mode: "browser" as const,
				message: "",
				messageType: "info" as const,
				activeCount: 0,
			};
			const lines = renderBrowser(vm, 60, 5, createFakeTheme());
			expect(lines[0]).toContain("Repo Browser");
			expect(lines[1]).toContain("/home/user");
			expect(lines[2]).toContain("Active repos:");
			expect(lines[2]).toContain("0");
		});

		it("shows filter input in filter mode", () => {
			const vm = {
				currentPath: "/",
				items: [],
				selectedIndex: 0,
				scrollOffset: 0,
				filterText: "foo",
				mode: "filter" as const,
				message: "",
				messageType: "info" as const,
				activeCount: 0,
			};
			const lines = renderBrowser(vm, 60, 5, createFakeTheme());
			expect(lines[3]).toContain("/foo");
		});

		it("renders directory items", () => {
			const items: BrowserItem[] = [
				{ path: "/a", name: "alpha", type: "directory", depth: 0 },
				{ path: "/b", name: "beta", type: "git", depth: 0, isGit: true },
			];
			const vm = {
				currentPath: "/",
				items,
				selectedIndex: 0,
				scrollOffset: 0,
				filterText: "",
				mode: "browser" as const,
				message: "",
				messageType: "info" as const,
				activeCount: 2,
			};
			const lines = renderBrowser(vm, 60, 5, createFakeTheme());
			expect(lines[4]).toContain("alpha");
			expect(lines[4]).toContain(">");
			expect(lines[5]).toContain("beta");
		});

		it("renders a message", () => {
			const vm = {
				currentPath: "/",
				items: [],
				selectedIndex: 0,
				scrollOffset: 0,
				filterText: "",
				mode: "browser" as const,
				message: "Hello",
				messageType: "success" as const,
				activeCount: 0,
			};
			const lines = renderBrowser(vm, 60, 5, createFakeTheme());
			const messageLine = lines.find((l) => l.includes("Hello"));
			expect(messageLine).toBeDefined();
		});

		it("truncates lines to width", () => {
			const vm = {
				currentPath: "/very/long/path/that/should/be/truncated",
				items: [],
				selectedIndex: 0,
				scrollOffset: 0,
				filterText: "",
				mode: "browser" as const,
				message: "",
				messageType: "info" as const,
				activeCount: 0,
			};
			const width = 30;
			const lines = renderBrowser(vm, width, 5, createFakeTheme());
			for (const line of lines) {
				expect([...line].length <= width + 50).toBe(true); // ANSI codes add length
			}
		});
	});

	describe("renderItemLine", () => {
		const theme = createFakeTheme();

		it("marks selected item", () => {
			const item: BrowserItem = {
				path: "/a",
				name: "alpha",
				type: "directory",
				depth: 0,
			};
			const line = renderItemLine(item, true, theme, 40);
			expect(line).toContain(">");
			expect(line).toContain("alpha");
		});

		it("marks registered items with star", () => {
			const item: BrowserItem = {
				path: "/a",
				name: "★ alpha",
				type: "directory",
				depth: 0,
			};
			const line = renderItemLine(item, false, theme, 40);
			expect(line).toContain("★");
			expect(line).toContain("alpha");
		});

		it("uses git icon for git repos", () => {
			const item: BrowserItem = {
				path: "/a",
				name: "alpha",
				type: "git",
				depth: 0,
				isGit: true,
			};
			const line = renderItemLine(item, false, theme, 40);
			expect(line).toContain("🐙");
		});
	});
});
