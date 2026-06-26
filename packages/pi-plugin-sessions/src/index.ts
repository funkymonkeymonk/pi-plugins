import type {
	ExtensionAPI,
	ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import { registerCommands } from "./commands.js";
import { registerTools } from "./tools.js";
import type { SessionCheckpoint, SessionsPluginState } from "./types.js";
import { captureSnapshot, hasVcs } from "./vcs.js";

const STATE_TYPE = "pi-plugin-sessions";

export default function (pi: ExtensionAPI) {
	// In-memory state
	const checkpoints: SessionCheckpoint[] = [];

	/**
	 * Restore checkpoints from session entries
	 */
	const restoreState = (ctx: ExtensionContext) => {
		const entries = ctx.sessionManager.getEntries();
		for (let i = entries.length - 1; i >= 0; i--) {
			const entry = entries[i];
			if (entry.type === "custom" && entry.customType === STATE_TYPE) {
				const state = entry.data as SessionsPluginState;
				if (state.checkpoints) {
					// Merge with existing, dedup by entryId
					const seen = new Set(checkpoints.map((cp) => cp.entryId));
					for (const cp of state.checkpoints) {
						if (!seen.has(cp.entryId)) {
							checkpoints.push(cp);
							seen.add(cp.entryId);
						}
					}
				}
				break;
			}
		}
		// Sort by timestamp
		checkpoints.sort(
			(a, b) => (a.snapshot.timestamp || 0) - (b.snapshot.timestamp || 0),
		);
	};

	/**
	 * Persist current checkpoints to session
	 */
	const saveState = () => {
		pi.appendEntry(STATE_TYPE, { checkpoints } as SessionsPluginState);
	};

	const appendCheckpoint = (cp: SessionCheckpoint) => {
		checkpoints.push(cp);
		saveState();
	};

	// Restore on session lifecycle events
	pi.on("session_start", async (_event, ctx) => {
		restoreState(ctx);
	});

	pi.on("session_tree", async (_event, ctx) => {
		restoreState(ctx);
	});

	// Auto-capture VCS state on every turn end
	pi.on("turn_end", async (event, ctx) => {
		const cwd = ctx.cwd;
		if (!hasVcs(cwd)) return;

		// Capture snapshot
		const snapshot = captureSnapshot(cwd);
		if (!snapshot.revision) return;

		// Avoid duplicate snapshots for the same entry
		const lastCp = checkpoints[checkpoints.length - 1];
		if (lastCp && lastCp.entryId === ctx.sessionManager.getLeafId()) {
			return;
		}

		const leafId = ctx.sessionManager.getLeafId();
		if (!leafId) return;
		const checkpoint: SessionCheckpoint = {
			entryId: leafId,
			snapshot,
		};

		checkpoints.push(checkpoint);
		saveState();
	});

	// Provide getters
	const getCheckpoints = () => checkpoints;
	const getCwd = () => process.cwd();

	// Register tools and commands
	registerTools(pi, getCwd, appendCheckpoint);
	registerCommands(pi, getCwd, getCheckpoints, appendCheckpoint);

	// Set status indicator when VCS is active
	pi.on("session_start", async (_event, ctx) => {
		if (hasVcs(ctx.cwd)) {
			const vcs = captureSnapshot(ctx.cwd);
			ctx.ui.setStatus("vcs", `${vcs.type}:${vcs.revision.slice(0, 6)}`);
		}
	});
}
