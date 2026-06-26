import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import type { SessionCheckpoint } from "./types.js";
import { captureSnapshot, formatSnapshot, hasVcs } from "./vcs.js";

export function registerTools(
	pi: ExtensionAPI,
	getCwd: () => string,
	appendCheckpoint: (checkpoint: SessionCheckpoint) => void,
) {
	pi.registerTool({
		name: "vcs_checkpoint",
		label: "VCS Checkpoint",
		description:
			"Create a named checkpoint linking current session point to VCS state. Use after meaningful changes.",
		parameters: Type.Object({
			label: Type.String({
				description: "Human-readable label (e.g., 'before-refactor')",
			}),
		}),
		promptSnippet: "Create a named VCS checkpoint",
		promptGuidelines: [
			"Use vcs_checkpoint after completing a significant refactoring or design decision.",
			"Use descriptive labels so you can find the checkpoint later in /vcs-log.",
		],

		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			if (!hasVcs(cwd)) {
				return {
					content: [
						{ type: "text", text: "No VCS detected in current directory" },
					],
					details: { error: "no vcs" },
				};
			}

			const snapshot = captureSnapshot(cwd);
			const leafId = ctx.sessionManager.getLeafId();
			if (!leafId) {
				return {
					content: [{ type: "text", text: "No active session entry" }],
					details: { error: "no leaf" },
				};
			}
			const checkpoint: SessionCheckpoint = {
				entryId: leafId,
				snapshot,
				label: params.label,
			};
			appendCheckpoint(checkpoint);

			return {
				content: [
					{
						type: "text",
						text: `Checkpoint "${params.label}": ${formatSnapshot(snapshot)}`,
					},
				],
				details: { checkpoint },
			};
		},

		renderResult(result, _options, theme, _context) {
			const details = result.details as
				| { checkpoint?: SessionCheckpoint; error?: string }
				| undefined;
			if (!details) return new Text("", 0, 0);
			if (details.error) {
				return new Text(
					theme.fg("error", `Checkpoint failed: ${details.error}`),
					0,
					0,
				);
			}
			const cp = details.checkpoint;
			if (!cp) return new Text("", 0, 0);
			return new Text(
				theme.fg("success", `✓ Checkpoint: `) +
					theme.fg("accent", cp.label || "unnamed") +
					theme.fg("muted", ` → ${formatSnapshot(cp.snapshot)}`),
				0,
				0,
			);
		},
	});

	pi.registerTool({
		name: "vcs_state",
		label: "VCS State",
		description:
			"Show current version control state (revision, bookmarks, description)",
		parameters: Type.Object({}),
		async execute(_toolCallId, _params, _signal, _onUpdate, _ctx) {
			const cwd = getCwd();
			if (!hasVcs(cwd)) {
				return {
					content: [{ type: "text", text: "No VCS detected" }],
					details: { error: "no vcs" },
				};
			}

			const snapshot = captureSnapshot(cwd);
			return {
				content: [
					{
						type: "text",
						text: formatSnapshot(snapshot),
					},
				],
				details: { snapshot },
			};
		},

		renderResult(result, _options, theme, _context) {
			const details = result.details as
				| { snapshot?: import("./types.js").VcsSnapshot; error?: string }
				| undefined;
			if (!details || details.error) {
				return new Text(theme.fg("dim", "No VCS"), 0, 0);
			}
			const snap = details.snapshot;
			if (!snap) return new Text("", 0, 0);
			return new Text(
				theme.fg("muted", `${snap.type}: `) +
					theme.fg("accent", snap.revision) +
					(snap.bookmarks?.length
						? theme.fg("dim", ` (${snap.bookmarks.join(", ")})`)
						: ""),
				0,
				0,
			);
		},
	});
}
