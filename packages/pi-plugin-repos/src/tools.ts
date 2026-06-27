import { execSync } from "node:child_process";
import { resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { getRepoName, isGitRepo } from "./repo-utils.js";
import type { RegisteredRepo } from "./types.js";

export interface ToolDeps {
	getRepos: () => RegisteredRepo[];
	setRepos: (repos: RegisteredRepo[]) => void;
	getCwd: () => string;
	getSearchRoots: () => string[];
}

async function addRepo(
	path: string,
	getRepos: () => RegisteredRepo[],
	setRepos: (repos: RegisteredRepo[]) => void,
): Promise<{ success: boolean; repo?: RegisteredRepo; message?: string }> {
	const absolutePath = resolve(path);
	const repos = getRepos();
	if (repos.some((r) => r.path === absolutePath)) {
		return { success: false, message: "Already in context" };
	}

	const type = (await isGitRepo(absolutePath)) ? "git" : "directory";
	const repo: RegisteredRepo = {
		path: absolutePath,
		name: getRepoName(absolutePath, type),
		type,
	};
	setRepos([...repos, repo]);
	return { success: true, repo };
}

export function registerTools(pi: ExtensionAPI, deps: ToolDeps) {
	const { getRepos, setRepos, getSearchRoots } = deps;

	// list_repos: show LLM what repos are active
	pi.registerTool({
		name: "list_repos",
		label: "List Repos",
		description:
			"List all repositories/directories currently in the active multi-repo context.",
		parameters: Type.Object({}),
		promptSnippet:
			"List active repositories and directories in the multi-repo context.",
		promptGuidelines: [
			"Use list_repos when the user refers to 'active repos', 'context repos', or 'registered directories'.",
		],
		async execute() {
			const repos = getRepos();
			if (repos.length === 0) {
				return {
					content: [{ type: "text", text: "No active repos in context." }],
					details: { repos: [] },
				};
			}
			const lines = repos.map(
				(r, i) => `${i + 1}. ${r.name} (${r.type}) - ${r.path}`,
			);
			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: { repos },
			};
		},
	});

	// add_repo: add a directory or git repo to context
	pi.registerTool({
		name: "add_repo",
		label: "Add Repo",
		description:
			"Add a repository or directory to the active multi-repo context by absolute or relative path.",
		parameters: Type.Object({
			path: Type.String({ description: "Path to the repo or directory" }),
		}),
		promptSnippet: "Add a repo or directory to the active multi-repo context.",
		promptGuidelines: [
			"Use add_repo when the user wants to include another repo/directory in the working context.",
		],
		async execute(_toolCallId, params) {
			const result = await addRepo(params.path, getRepos, setRepos);
			if (!result.success) {
				throw new Error(result.message ?? "Failed to add repo");
			}
			return {
				content: [
					{
						type: "text",
						text: `Added ${result.repo?.name} (${result.repo?.path}) as ${result.repo?.type}.`,
					},
				],
				details: { repo: result.repo },
			};
		},
	});

	// remove_repo: remove from context
	pi.registerTool({
		name: "remove_repo",
		label: "Remove Repo",
		description:
			"Remove a repository or directory from the active multi-repo context by path or name.",
		parameters: Type.Object({
			path_or_name: Type.String({
				description: "Path or name of the repo to remove",
			}),
		}),
		promptSnippet: "Remove a repo from the active multi-repo context.",
		promptGuidelines: [
			"Use remove_repo when the user wants to stop tracking a repo/directory in the working context.",
		],
		async execute(_toolCallId, params) {
			const repos = getRepos();
			const input = params.path_or_name;
			const normalized = resolve(input);
			const filtered = repos.filter(
				(r) => r.path !== normalized && r.name !== input && r.path !== input,
			);
			if (filtered.length === repos.length) {
				throw new Error(`Repo not found: ${input}`);
			}
			setRepos(filtered);
			return {
				content: [
					{ type: "text", text: `Removed ${input} from active context.` },
				],
				details: { removed: input },
			};
		},
	});

	// search_repos: find repos/directories by name under search roots
	pi.registerTool({
		name: "search_repos",
		label: "Search Repos",
		description:
			"Search the filesystem for directories or git repositories matching a name pattern.",
		parameters: Type.Object({
			query: Type.String({
				description: "Directory/repo name or substring to search for",
			}),
			max_results: Type.Optional(
				Type.Number({ default: 20, description: "Maximum results to return" }),
			),
		}),
		promptSnippet:
			"Search the filesystem for directories or git repos by name.",
		promptGuidelines: [
			"Use search_repos when the user wants to find a repo/directory by name across the filesystem.",
		],
		async execute(_toolCallId, params, signal) {
			const query = params.query.toLowerCase();
			const maxResults = params.max_results ?? 20;
			const roots = getSearchRoots();

			const results: Array<{
				path: string;
				name: string;
				type: "git" | "directory";
			}> = [];

			for (const root of roots) {
				if (signal?.aborted) break;
				try {
					// Prefer fd, fall back to find
					let output = "";
					try {
						output = execSync(
							`fd --type d --max-depth 4 --color never . ${JSON.stringify(root)}`,
							{
								encoding: "utf-8",
								timeout: 10000,
								stdio: ["pipe", "pipe", "pipe"],
							},
						);
					} catch {
						output = execSync(
							`find ${JSON.stringify(root)} -maxdepth 4 -type d`,
							{
								encoding: "utf-8",
								timeout: 10000,
								stdio: ["pipe", "pipe", "pipe"],
							},
						);
					}

					const paths = output
						.split("\n")
						.filter((p) => p.trim() && p.toLowerCase().includes(query));

					for (const p of paths) {
						if (results.length >= maxResults) break;
						const type = (await isGitRepo(p)) ? "git" : "directory";
						results.push({ path: p, name: getRepoName(p, type), type });
					}
				} catch {
					// Continue with next root
				}
			}

			if (results.length === 0) {
				return {
					content: [
						{
							type: "text",
							text: `No directories/repos found matching '${params.query}'.`,
						},
					],
					details: { results: [] },
				};
			}

			const lines = results.map(
				(r, i) => `${i + 1}. ${r.name} (${r.type}) - ${r.path}`,
			);
			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: { results },
			};
		},
	});

	// read_repo_file: read a file relative to a registered repo
	pi.registerTool({
		name: "read_repo_file",
		label: "Read Repo File",
		description:
			"Read a file relative to one of the active repos by name or path.",
		parameters: Type.Object({
			repo: Type.String({ description: "Name or path of the registered repo" }),
			file_path: Type.String({
				description: "File path relative to the repo root",
			}),
		}),
		promptSnippet:
			"Read a file from one of the active repos by repo name and relative path.",
		promptGuidelines: [
			"Use read_repo_file when reading from a specific registered repo by name rather than an absolute path.",
		],
		async execute(_toolCallId, params) {
			const repos = getRepos();
			const repo = repos.find(
				(r) =>
					r.name === params.repo ||
					r.path === params.repo ||
					r.path === resolve(params.repo),
			);
			if (!repo) {
				throw new Error(`Repo not found in context: ${params.repo}`);
			}
			const fullPath = resolve(repo.path, params.file_path);
			const { readFile } = await import("node:fs/promises");
			try {
				const content = await readFile(fullPath, "utf-8");
				return {
					content: [{ type: "text", text: content }],
					details: { repo: repo.path, file: params.file_path },
				};
			} catch (e) {
				const message = e instanceof Error ? e.message : String(e);
				throw new Error(`Failed to read ${fullPath}: ${message}`);
			}
		},
	});
}
