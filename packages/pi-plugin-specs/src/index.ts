import type {
	ExtensionAPI,
	ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { Key } from "@earendil-works/pi-tui";
import { registerSpecCommands } from "./commands.js";
import { resolveSpecConfig } from "./config.js";
import { canWriteInPlanMode } from "./plan-mode.js";
import { registerSpecTools } from "./tools.js";
import type { SpecsPluginState } from "./types.js";

const STATE_TYPE = "pi-plugin-specs";

export default function (pi: ExtensionAPI) {
	let planModeEnabled = false;

	const getCwd = () => process.cwd();

	function updateStatus(ctx: ExtensionContext) {
		if (planModeEnabled) {
			ctx.ui.setStatus("spec-mode", ctx.ui.theme.fg("warning", "⏸ spec"));
		} else {
			ctx.ui.setStatus("spec-mode", undefined);
		}
	}

	function persistState() {
		pi.appendEntry(STATE_TYPE, {
			planModeEnabled,
		} as SpecsPluginState);
	}

	function restoreState(ctx: ExtensionContext) {
		const entries = ctx.sessionManager.getEntries();
		for (let i = entries.length - 1; i >= 0; i--) {
			const entry = entries[i];
			if (entry.type === "custom" && entry.customType === STATE_TYPE) {
				const state = entry.data as SpecsPluginState;
				planModeEnabled = state.planModeEnabled ?? false;
				break;
			}
		}
	}

	// Block non-spec writes when plan mode is active
	pi.on("tool_call", async (event, ctx) => {
		if (!planModeEnabled) return;
		if (event.toolName !== "write" && event.toolName !== "edit") return;

		const path = event.input.path as string;
		const cwd = getCwd();
		const config = resolveSpecConfig(cwd);

		// Normalize to relative path for checking
		const relPath =
			require("node:path").relative(
				cwd,
				require("node:path").resolve(cwd, path),
			) || path;

		const check = canWriteInPlanMode(relPath, config);
		if (!check.allowed) {
			if (ctx.hasUI) {
				ctx.ui.notify(`Blocked write: ${relPath}`, "warning");
			}
			return { block: true, reason: check.reason };
		}
	});

	// Inject planning mode context before agent starts
	pi.on("before_agent_start", async () => {
		if (!planModeEnabled) return;
		return {
			message: {
				customType: "spec-mode-context",
				content: `[SPEC PLANNING MODE ACTIVE]
You are in spec planning mode. Only spec files may be written or edited.

Guidelines:
- Create specs using the spec_create tool before implementation.
- Allowed spec locations and patterns are configured in .pi/settings.json under "specs".
- Do not attempt to write implementation code while in this mode.
- Use /spec-mode to toggle planning mode off when ready to implement.
`,
				display: false,
			},
		};
	});

	// Restore state on session events
	pi.on("session_start", async (_event, ctx) => {
		restoreState(ctx);
		updateStatus(ctx);
	});

	pi.on("session_tree", async (_event, ctx) => {
		restoreState(ctx);
		updateStatus(ctx);
	});

	// Register commands and tools
	const getPlanMode = () => planModeEnabled;
	const setPlanMode = (v: boolean) => {
		planModeEnabled = v;
	};

	registerSpecTools(pi, getCwd, getPlanMode);
	registerSpecCommands(pi, getCwd, getPlanMode, setPlanMode, persistState);

	// Keyboard shortcut Ctrl+Alt+S to toggle spec mode
	pi.registerShortcut(Key.ctrlAlt("s"), {
		description: "Toggle spec planning mode",
		handler: async (ctx) => {
			const next = !planModeEnabled;
			setPlanMode(next);
			persistState();
			if (next) {
				ctx.ui.notify("Spec planning mode enabled", "info");
			} else {
				ctx.ui.notify("Spec planning mode disabled", "info");
			}
			updateStatus(ctx);
		},
	});
}
