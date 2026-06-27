import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { opSignin } from "./op.js";
import type { InjectedSecret } from "./types.js";

export function registerCommands(
	pi: ExtensionAPI,
	getInjectedSecrets: () => InjectedSecret[],
	setInjectedSecrets: (secrets: InjectedSecret[]) => void,
) {
	pi.registerCommand("op:signin", {
		description: "Sign in to 1Password",
		handler: async (_args, ctx) => {
			try {
				await opSignin();
				ctx.ui.notify("Signed in to 1Password", "info");
			} catch (err) {
				ctx.ui.notify(
					`1Password signin failed: ${err instanceof Error ? err.message : String(err)}`,
					"error",
				);
			}
		},
	});

	pi.registerCommand("op:env", {
		description: "Show injected 1Password secrets as shell exports",
		handler: async (_args, ctx) => {
			const secrets = getInjectedSecrets();
			if (secrets.length === 0) {
				ctx.ui.notify("No injected secrets", "info");
				return;
			}
			const lines = secrets.map(
				(s) =>
					`export ${s.name}="${s.reference}"${s.description ? ` # ${s.description}` : ""}`,
			);
			ctx.ui.notify(lines.join("\n  "), "info");
		},
	});

	pi.registerCommand("op:clear", {
		description: "Clear all injected 1Password secrets",
		handler: async (_args, ctx) => {
			setInjectedSecrets([]);
			ctx.ui.notify("Cleared injected secrets", "info");
		},
	});
}
