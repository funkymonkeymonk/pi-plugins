import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type {
	ExtensionAPI,
	ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { registerCommands } from "./commands.js";
import { getRepoName, isGitRepo, readFilePreview } from "./repo-utils.js";
import { registerTools } from "./tools.js";
import type { RegisteredRepo, ReposPluginState } from "./types.js";

const STATE_TYPE = "pi-plugin-repos";
const DEFAULT_SEARCH_ROOTS = [process.env.HOME || "/", "/Users"];

export default function (pi: ExtensionAPI) {
	// In-memory state
	let repos: RegisteredRepo[] = [];
	let searchRoots: string[] = [...DEFAULT_SEARCH_ROOTS];

	/**
	 * Restore state from session entries on startup / reload / tree nav
	 */
	const restoreState = (ctx: ExtensionContext) => {
		const entries = ctx.sessionManager.getEntries();
		for (let i = entries.length - 1; i >= 0; i--) {
			const entry = entries[i];
			if (entry.type === "custom" && entry.customType === STATE_TYPE) {
				const state = entry.data as ReposPluginState;
				repos = state.repos || [];
				if (state.searchRoots?.length) {
					searchRoots = state.searchRoots;
				}
				break;
			}
		}
	};

	/**
	 * Persist current repos list to session
	 */
	const saveState = () => {
		pi.appendEntry(STATE_TYPE, { repos, searchRoots } as ReposPluginState);
	};

	/**
	 * Auto-detect if cwd is a git repo and add it
	 */
	const autoDetectRepo = async (ctx: ExtensionContext) => {
		if (await isGitRepo(ctx.cwd)) {
			if (!repos.find((r) => r.path === ctx.cwd)) {
				repos.push({
					path: ctx.cwd,
					name: getRepoName(ctx.cwd, "git"),
					type: "git",
				});
				saveState();
			}
		}
	};

	// Restore on session lifecycle events
	pi.on("session_start", async (_event, ctx) => {
		restoreState(ctx);
		await autoDetectRepo(ctx);
	});

	pi.on("session_tree", async (_event, ctx) => {
		restoreState(ctx);
	});

	// Provide getters/setters for tools and commands
	const getRepos = () => repos;
	const setRepos = (newRepos: RegisteredRepo[]) => {
		repos = newRepos;
		saveState();
	};
	const getCwd = () => process.cwd();
	const getSearchRoots = () => searchRoots;

	// Register tools and commands
	registerTools(pi, { getRepos, setRepos, getCwd, getSearchRoots });
	registerCommands(pi, { getRepos, setRepos, getCwd });

	// Inject context about active repos into system prompt
	pi.on("before_agent_start", async (_event, ctx) => {
		if (repos.length === 0) return {};

		const lines: string[] = [];
		lines.push("## Active Multi-Repo Context");
		lines.push(
			"The following repositories/directories are part of the current working context. You may read, write, and execute commands across any of them using absolute paths.",
		);
		lines.push("");

		for (const repo of repos) {
			lines.push(`### ${repo.name} (${repo.type})`);
			lines.push(`- Path: ${repo.path}`);

			// Include AGENTS.md if present
			const agentsPath = resolve(repo.path, "AGENTS.md");
			if (existsSync(agentsPath)) {
				const preview = await readFilePreview(agentsPath, 100);
				if (preview) {
					lines.push("- AGENTS.md:");
					lines.push("```markdown");
					lines.push(preview);
					lines.push("```");
				}
			}

			// Include README.md preview for git repos
			if (repo.type === "git") {
				const readmePath = resolve(repo.path, "README.md");
				if (existsSync(readmePath)) {
					const preview = await readFilePreview(readmePath, 50);
					if (preview) {
						lines.push("- README.md preview:");
						lines.push("```markdown");
						lines.push(preview);
						lines.push("```");
					}
				}
			}
			lines.push("");
		}

		return {
			systemPrompt: `${_event.systemPrompt}\n\n${lines.join("\n")}`,
		};
	});

	// Set a status indicator when repos are active
	pi.on("session_start", async (_event, ctx) => {
		if (repos.length > 0) {
			const total = repos.length;
			ctx.ui.setStatus("repos", `📁 ${total} repo${total > 1 ? "s" : ""}`);
		}
	});
}
