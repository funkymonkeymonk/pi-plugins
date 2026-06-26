import type {
	ExtensionAPI,
	ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { registerCommands } from "./commands.js";
import { isDevenvProject } from "./devenv.js";
import { registerTools } from "./tools.js";
import type { DevenvPluginState, DevenvProject } from "./types.js";

const STATE_TYPE = "pi-plugin-devenv";

export default function (pi: ExtensionAPI) {
	// In-memory state
	let projects: DevenvProject[] = [];

	/**
	 * Restore state from session entries on startup / reload / tree nav
	 */
	const restoreState = (ctx: ExtensionContext) => {
		const entries = ctx.sessionManager.getEntries();
		for (let i = entries.length - 1; i >= 0; i--) {
			const entry = entries[i];
			if (entry.type === "custom" && entry.customType === STATE_TYPE) {
				const state = entry.data as DevenvPluginState;
				projects = state.projects || [];
				break;
			}
		}
	};

	/**
	 * Persist current projects list to session
	 */
	const saveState = () => {
		pi.appendEntry(STATE_TYPE, { projects } as DevenvPluginState);
	};

	/**
	 * Auto-detect if cwd is a devenv project and add it
	 */
	const autoDetectProject = async (ctx: ExtensionContext) => {
		if (await isDevenvProject(ctx.cwd)) {
			if (!projects.find((p) => p.path === ctx.cwd)) {
				projects.push({
					path: ctx.cwd,
					name: ctx.cwd.split("/").pop() || ctx.cwd,
				});
				saveState();
			}
		}
	};

	// Restore on session lifecycle events
	pi.on("session_start", async (_event, ctx) => {
		restoreState(ctx);
		await autoDetectProject(ctx);
	});

	pi.on("session_tree", async (_event, ctx) => {
		restoreState(ctx);
	});

	// Provide getters/setters for tools
	const getProjects = () => projects;
	const _setProjects = (newProjects: DevenvProject[]) => {
		projects = newProjects;
		saveState();
	};
	const getCwd = () => process.cwd();

	// Register tools and commands
	registerTools(pi, getProjects, getCwd, (project) => {
		projects.push(project);
		saveState();
	});
	registerCommands(pi, getProjects, getCwd);

	// Set a status indicator when devenv projects are active
	pi.on("session_start", async (_event, ctx) => {
		if (projects.length > 0) {
			const total = projects.length;
			ctx.ui.setStatus("devenv", `🛠 ${total} project${total > 1 ? "s" : ""}`);
		}
	});
}
