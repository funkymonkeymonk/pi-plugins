import { execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerTools } from "./tools.js";
import type { RegisteredRepo } from "./types.js";

function createMockPi(): ExtensionAPI & { tools: Map<string, any> } {
	const tools = new Map<string, any>();
	return {
		tools,
		registerTool: (def: any) => tools.set(def.name, def),
		on: () => {},
		appendEntry: () => {},
		registerCommand: () => {},
		getActiveTools: () => [],
		getAllTools: () => [],
		setActiveTools: () => {},
		getCommands: () => [],
		getFlag: () => undefined,
		registerFlag: () => {},
		registerShortcut: () => {},
		registerMessageRenderer: () => {},
		sendMessage: () => {},
		sendUserMessage: () => {},
		setSessionName: () => {},
		getSessionName: () => undefined,
		setLabel: () => {},
		getThinkingLevel: () => "off",
		setThinkingLevel: () => {},
		setModel: async () => false,
		exec: async () => ({ stdout: "", stderr: "", code: 0, killed: false }),
		events: { on: () => {}, emit: () => {} },
		registerProvider: () => {},
		unregisterProvider: () => {},
	} as unknown as ExtensionAPI & { tools: Map<string, any> };
}

describe("registerTools", () => {
	let repos: RegisteredRepo[] = [];
	const searchRoots: string[] = ["/tmp"];
	const getRepos = () => repos;
	const setRepos = (r: RegisteredRepo[]) => {
		repos = r;
	};
	const getCwd = () => "/tmp";
	const getSearchRoots = () => searchRoots;

	beforeEach(() => {
		repos = [];
	});

	it("registers expected tools", () => {
		const pi = createMockPi();
		registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
		expect(pi.tools.has("list_repos")).toBe(true);
		expect(pi.tools.has("add_repo")).toBe(true);
		expect(pi.tools.has("remove_repo")).toBe(true);
		expect(pi.tools.has("search_repos")).toBe(true);
		expect(pi.tools.has("read_repo_file")).toBe(true);
	});

	describe("list_repos", () => {
		it("returns empty list when no repos", async () => {
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			const result = await pi.tools.get("list_repos").execute("id", {});
			expect(result.content[0].text).toContain("No active repos");
			expect(result.details.repos).toEqual([]);
		});

		it("lists active repos", async () => {
			repos = [{ path: "/a", name: "alpha", type: "git" }];
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			const result = await pi.tools.get("list_repos").execute("id", {});
			expect(result.content[0].text).toContain("alpha");
			expect(result.content[0].text).toContain("/a");
		});
	});

	describe("add_repo", () => {
		let tempDir: string;

		beforeEach(() => {
			tempDir = mkdtempSync(join(tmpdir(), "add-repo-test-"));
		});

		afterEach(() => {
			rmSync(tempDir, { recursive: true, force: true });
		});

		it("adds a directory to context", async () => {
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			const result = await pi.tools
				.get("add_repo")
				.execute("id", { path: tempDir });
			expect(result.success).not.toBeDefined();
			expect(repos.length).toBe(1);
			expect(repos[0]?.path).toBe(resolve(tempDir));
			expect(repos[0]?.type).toBe("directory");
		});

		it("rejects duplicate paths", async () => {
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			await pi.tools.get("add_repo").execute("id", { path: tempDir });
			await expect(
				pi.tools.get("add_repo").execute("id", { path: tempDir }),
			).rejects.toThrow("Already in context");
		});

		it("detects git repos", async () => {
			execSync("git init", { cwd: tempDir, stdio: "ignore" });
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			await pi.tools.get("add_repo").execute("id", { path: tempDir });
			expect(repos[0]?.type).toBe("git");
		});
	});

	describe("remove_repo", () => {
		it("removes by name", async () => {
			repos = [{ path: "/a", name: "alpha", type: "git" }];
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			await pi.tools
				.get("remove_repo")
				.execute("id", { path_or_name: "alpha" });
			expect(repos.length).toBe(0);
		});

		it("throws when repo not found", async () => {
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			await expect(
				pi.tools.get("remove_repo").execute("id", { path_or_name: "missing" }),
			).rejects.toThrow("Repo not found");
		});
	});

	describe("read_repo_file", () => {
		let tempDir: string;

		beforeEach(() => {
			tempDir = mkdtempSync(join(tmpdir(), "read-repo-test-"));
		});

		afterEach(() => {
			rmSync(tempDir, { recursive: true, force: true });
		});

		it("reads a file relative to a registered repo", async () => {
			writeFileSync(join(tempDir, "hello.txt"), "world");
			repos = [{ path: tempDir, name: "alpha", type: "directory" }];
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			const result = await pi.tools
				.get("read_repo_file")
				.execute("id", { repo: "alpha", file_path: "hello.txt" });
			expect(result.content[0].text).toBe("world");
		});

		it("throws when repo not found", async () => {
			const pi = createMockPi();
			registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
			await expect(
				pi.tools
					.get("read_repo_file")
					.execute("id", { repo: "missing", file_path: "x" }),
			).rejects.toThrow("Repo not found");
		});
	});
});
