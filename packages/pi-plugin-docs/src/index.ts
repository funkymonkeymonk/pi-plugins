import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { registerDocsTools } from "./tools.js";
import { registerDocsCommands } from "./commands.js";

export default function (pi: ExtensionAPI) {
	const getCwd = () => process.cwd();

	registerDocsTools(pi, getCwd);
	registerDocsCommands(pi, getCwd);

	// Show docs status in footer when in a project with docs
	pi.on("session_start", async (_event, ctx) => {
		const { statSync } = require("node:fs");
		const hasDocs = ["docs", "doc", "Documentation", "documentation"].some((dir) => {
			try {
				return statSync(`${ctx.cwd}/${dir}`).isDirectory();
			} catch {
				return false;
			}
		});
		if (hasDocs) {
			ctx.ui.setStatus("docs", "📚 docs");
		}
	});
}
