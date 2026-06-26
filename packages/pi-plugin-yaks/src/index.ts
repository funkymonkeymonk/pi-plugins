import type {
	ExtensionAPI,
	ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { registerCommands } from "./commands.js";
import { registerTools } from "./tools.js";
import type { YakRepo, YaksPluginState } from "./types.js";
import { getGitRemoteName, isYaksRepo } from "./yx.js";

const STATE_TYPE = "pi-plugin-yaks";

export default function (pi: ExtensionAPI) {
	// In-memory state
	let repos: YakRepo[] = [];

	/**
	 * Restore state from session entries on startup / reload / tree nav
	 */
	const restoreState = (ctx: ExtensionContext) => {
		const entries = ctx.sessionManager.getEntries();
		for (let i = entries.length - 1; i >= 0; i--) {
			const entry = entries[i];
			if (entry.type === "custom" && entry.customType === STATE_TYPE) {
				const state = entry.data as YaksPluginState;
				repos = state.repos || [];
				break;
			}
		}
	};

	/**
	 * Persist current repos list to session
	 */
	const saveState = () => {
		pi.appendEntry(STATE_TYPE, { repos } as YaksPluginState);
	};

	/**
	 * Auto-detect if cwd is a yaks repo and add it
	 */
	const autoDetectRepo = async (ctx: ExtensionContext) => {
		if (await isYaksRepo(ctx.cwd)) {
			if (!repos.find((r) => r.path === ctx.cwd)) {
				repos.push({ path: ctx.cwd, name: getGitRemoteName(ctx.cwd) });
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
	const setRepos = (newRepos: YakRepo[]) => {
		repos = newRepos;
		saveState();
	};
	const getCwd = () => process.cwd();

	// Register tools and commands
	registerTools(pi, getRepos, getCwd, (repo) => {
		repos.push(repo);
		saveState();
	});
	registerCommands(pi, getRepos, setRepos, getCwd, async () => {
		// refreshRepos callback - re-detect current repo
		const currentCwd = process.cwd();
		if (await isYaksRepo(currentCwd)) {
			if (!repos.find((r) => r.path === currentCwd)) {
				repos.push({ path: currentCwd, name: getGitRemoteName(currentCwd) });
				saveState();
			}
		}
	});

	// Set a status indicator when yaks repos are active
	pi.on("session_start", async (_event, ctx) => {
		if (repos.length > 0) {
			const total = repos.length;
			ctx.ui.setStatus("yaks", `🦬 ${total} repo${total > 1 ? "s" : ""}`);
		}
	});
}
