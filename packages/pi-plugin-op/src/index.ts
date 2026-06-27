import type {
	ExtensionAPI,
	ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { registerCommands } from "./commands.js";
import { isOpAuthenticated } from "./op.js";
import { registerTools } from "./tools.js";
import type { InjectedSecret, OpPluginState } from "./types.js";

const STATE_TYPE = "pi-plugin-op";

export default function (pi: ExtensionAPI) {
	let injectedSecrets: InjectedSecret[] = [];

	/**
	 * Restore state from session entries on startup / reload / tree nav
	 */
	const restoreState = (ctx: ExtensionContext) => {
		const entries = ctx.sessionManager.getEntries();
		for (let i = entries.length - 1; i >= 0; i--) {
			const entry = entries[i];
			if (entry.type === "custom" && entry.customType === STATE_TYPE) {
				const state = entry.data as OpPluginState;
				injectedSecrets = state.injectedSecrets || [];
				break;
			}
		}
	};

	/**
	 * Persist current injected secrets to session
	 */
	const saveState = () => {
		pi.appendEntry(STATE_TYPE, { injectedSecrets } as OpPluginState);
	};

	// Restore on session lifecycle events
	pi.on("session_start", async (_event, ctx) => {
		restoreState(ctx);
	});

	pi.on("session_tree", async (_event, ctx) => {
		restoreState(ctx);
	});

	// Auth-aware bash interception
	pi.on("tool_call", async (event, ctx) => {
		if (event.toolName !== "bash") return;
		const command = (event.input as { command?: string }).command;
		if (!command) return;

		if (!containsOpCommand(command)) return;

		const authed = await isOpAuthenticated(3000);
		if (authed) return;

		if (!ctx.hasUI) {
			return {
				block: true,
				reason:
					"1Password requires interactive authorization. Run in interactive mode or authenticate with `op signin` before running this command.",
			};
		}

		ctx.ui.notify("1Password needs authorization", "warning");
		const ok = await ctx.ui.confirm(
			"Authorize 1Password",
			"A biometric or system auth popup should appear. Please authorize it, then click OK to continue.",
		);

		if (!ok) {
			return {
				block: true,
				reason: "User declined 1Password authorization",
			};
		}

		const authedAfter = await isOpAuthenticated(8000);
		if (!authedAfter) {
			return {
				block: true,
				reason:
					"1Password is still not authorized. Please unlock the 1Password app and try again.",
			};
		}
	});

	// Provide getters/setters for tools and commands
	const getInjectedSecrets = () => injectedSecrets;
	const setInjectedSecrets = (secrets: InjectedSecret[]) => {
		injectedSecrets = secrets;
		saveState();
	};

	registerTools(pi, getInjectedSecrets, setInjectedSecrets);
	registerCommands(pi, getInjectedSecrets, setInjectedSecrets);

	// Status indicator
	pi.on("session_start", async (_event, ctx) => {
		if (injectedSecrets.length > 0) {
			const total = injectedSecrets.length;
			ctx.ui.setStatus("op", `🔐 ${total} secret${total > 1 ? "s" : ""}`);
		}
	});
}

/**
 * Check whether a bash command contains an `op` subcommand that requires auth.
 * Excludes `op signin` since that is explicitly for authentication.
 */
function containsOpCommand(command: string): boolean {
	const segments = command.split(/&&|\|\||;|\||\$\(|`/);
	for (const segment of segments) {
		const trimmed = segment.trim();
		if (/^op\s+(?!signin\b)/.test(trimmed)) {
			return true;
		}
	}
	return false;
}
