import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { resolveSpecConfig } from "./config.js";
import { listTemplates } from "./templates.js";

export function registerSpecCommands(
	pi: ExtensionAPI,
	getCwd: () => string,
	getPlanMode: () => boolean,
	setPlanMode: (v: boolean) => void,
	saveState: () => void,
) {
	pi.registerCommand("spec-mode", {
		description: "Toggle spec planning mode (only spec files writable)",
		handler: async (_args, ctx) => {
			const next = !getPlanMode();
			setPlanMode(next);
			saveState();
			if (next) {
				ctx.ui.notify(
					"Spec planning mode enabled — only spec files are writable.",
					"info",
				);
			} else {
				ctx.ui.notify(
					"Spec planning mode disabled — full write access restored.",
					"info",
				);
			}
		},
	});

	pi.registerCommand("specs", {
		description: "Show spec plugin status and available templates",
		handler: async (_args, ctx) => {
			const cwd = getCwd();
			const config = resolveSpecConfig(cwd);
			const templates = listTemplates(config.templates);
			const mode = getPlanMode() ? "ON" : "OFF";

			const lines = [
				"Spec Plugin Status",
				"",
				`Planning mode: ${mode}`,
				`Spec directory: ${config.specDir}`,
				`Allowed patterns: ${config.allowedPatterns.length}`,
				`Blocked patterns: ${config.blockedPatterns.length}`,
				"",
				"Enabled templates:",
				...templates.map((t) => `  - ${t.name}: ${t.label}`),
			];

			ctx.ui.notify(lines.join("\n"), "info");
		},
	});
}
