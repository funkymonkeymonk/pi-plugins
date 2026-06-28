import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
	Container,
	Key,
	matchesKey,
	type SelectItem,
	SelectList,
	Text,
} from "@earendil-works/pi-tui";
import type { SessionCheckpoint, VcsSnapshot } from "./types.js";
import { createFork, formatSnapshot, hasVcs, restoreRevision } from "./vcs.js";

export function registerCommands(
	pi: ExtensionAPI,
	getCwd: () => string,
	getCheckpoints: () => SessionCheckpoint[],
	appendCheckpoint: (cp: SessionCheckpoint) => void,
) {
	// /vcs-log — Show session entries alongside VCS snapshots
	pi.registerCommand("vcs-log", {
		description: "Show session history correlated with VCS state",
		handler: async (_args, ctx) => {
			if (!ctx.hasUI) {
				// Print mode: just output text
				const checkpoints = getCheckpoints();
				if (checkpoints.length === 0) {
					console.log("No VCS checkpoints captured yet.");
					return;
				}
				for (const cp of checkpoints) {
					const label = cp.label ? `[${cp.label}] ` : "";
					console.log(`${label}${cp.entryId} → ${formatSnapshot(cp.snapshot)}`);
				}
				return;
			}

			const checkpoints = getCheckpoints();
			const branch = ctx.sessionManager.getBranch();

			// Build a merged timeline: combine session entries with checkpoints
			interface TimelineItem {
				entryId: string;
				role?: string;
				preview?: string;
				snapshot?: VcsSnapshot;
				label?: string;
			}

			const timeline: TimelineItem[] = [];
			const cpByEntry = new Map<string, SessionCheckpoint>();
			for (const cp of checkpoints) {
				cpByEntry.set(cp.entryId, cp);
			}

			for (const entry of branch) {
				const cp = cpByEntry.get(entry.id);
				let preview = "";
				let role = "";

				if (entry.type === "message") {
					const msg = entry.message;
					if ("role" in msg) {
						role = msg.role;
						if (msg.role === "user") {
							const content = msg.content;
							const text = Array.isArray(content)
								? (
										content.find(
											(c: { type?: string; text?: string }) =>
												c.type === "text",
										) as { text?: string } | undefined
									)?.text || ""
								: content;
							preview = text.slice(0, 60);
						} else if (msg.role === "assistant") {
							preview = msg.stopReason || "assistant";
						} else if (msg.role === "toolResult") {
							preview = msg.toolName || "tool";
						}
					}
				} else if (entry.type === "custom") {
					role = "checkpoint";
					preview = entry.customType || "custom";
				}

				timeline.push({
					entryId: entry.id,
					role,
					preview,
					snapshot: cp?.snapshot,
					label: cp?.label,
				});
			}

			// Reverse so newest is at bottom (like a log)
			timeline.reverse();

			await ctx.ui.custom<void>(
				(tui, theme, _kb, done) => {
					const container = new Container();
					container.addChild(
						new Text(theme.fg("accent", theme.bold("VCS Session Log")), 1, 1),
					);

					if (timeline.length === 0) {
						container.addChild(
							new Text(theme.fg("dim", "No entries yet."), 2, 0),
						);
					} else {
						for (const item of timeline.slice(0, 30)) {
							const roleColor =
								item.role === "user"
									? "text"
									: item.role === "assistant"
										? "accent"
										: item.role === "toolResult"
											? "muted"
											: "dim";
							const role = theme.fg(roleColor, `[${item.role || "?"}]`);
							const label = item.label
								? theme.fg("success", ` ${item.label} `)
								: "";
							const preview = item.preview
								? theme.fg("dim", ` ${item.preview.slice(0, 50)}`)
								: "";
							const vcs = item.snapshot
								? theme.fg(
										"muted",
										` → ${item.snapshot.type}:${item.snapshot.revision.slice(0, 8)}`,
									)
								: "";
							container.addChild(
								new Text(`${role}${label}${preview}${vcs}`, 2, 0),
							);
						}
						if (timeline.length > 30) {
							container.addChild(
								new Text(
									theme.fg("dim", `... ${timeline.length - 30} more entries`),
									2,
									0,
								),
							);
						}
					}

					container.addChild(new Text("", 0, 0));
					container.addChild(
						new Text(theme.fg("dim", "Press Esc to close"), 1, 0),
					);

					return {
						render: (w) => container.render(w),
						invalidate: () => container.invalidate(),
						handleInput: (data) => {
							if (matchesKey(data, Key.escape) || matchesKey(data, "ctrl+c")) {
								done();
							}
						},
					};
				},
				{
					overlay: true,
					overlayOptions: {
						anchor: "center",
						width: "95%",
						maxHeight: "90%",
					},
				},
			);
		},
	});

	// /vcs-fork — Create a VCS fork (jj workspace/bookmark or git branch) from a checkpoint
	pi.registerCommand("vcs-fork", {
		description:
			"Create a jj workspace/bookmark or git branch from a session checkpoint",
		getArgumentCompletions: (_prefix) => null,
		handler: async (args, ctx) => {
			const cwd = getCwd();
			if (!hasVcs(cwd)) {
				ctx.ui.notify("No VCS detected in current directory", "error");
				return;
			}

			const checkpoints = getCheckpoints();
			if (checkpoints.length === 0) {
				ctx.ui.notify(
					"No checkpoints to fork from. Use vcs_checkpoint first.",
					"warning",
				);
				return;
			}

			// Parse args: [name] [--from <label|revision>]
			const parts = args.trim().split(/\s+/);
			const fromIdx = parts.indexOf("--from");
			let name = "";
			let fromRef = "";

			if (fromIdx >= 0) {
				name = parts.slice(0, fromIdx).join(" ");
				fromRef = parts.slice(fromIdx + 1).join(" ");
			} else {
				name = args.trim();
			}

			// If no name or no from-ref, show interactive selector
			if (!name || !fromRef) {
				// Select checkpoint to fork from
				const items: SelectItem[] = checkpoints.map((cp, i) => ({
					value: String(i),
					label: cp.label || cp.entryId.slice(0, 8),
					description: formatSnapshot(cp.snapshot),
				}));

				const selectedIdx = await ctx.ui.custom<string | null>(
					(_tui, theme, _kb, done) => {
						const container = new Container();
						container.addChild(
							new Text(
								theme.fg("accent", theme.bold("Fork from checkpoint")),
								1,
								1,
							),
						);
						const list = new SelectList(items, Math.min(items.length, 10), {
							selectedPrefix: (t) => theme.fg("accent", t),
							selectedText: (t) => theme.fg("accent", t),
							description: (t) => theme.fg("muted", t),
							scrollInfo: (t) => theme.fg("dim", t),
							noMatch: (t) => theme.fg("dim", t),
						});
						list.onSelect = (item) => done(item.value);
						list.onCancel = () => done(null);
						container.addChild(list);
						container.addChild(
							new Text(
								theme.fg("dim", "↑↓ navigate • enter select • esc cancel"),
								1,
								0,
							),
						);
						return {
							render: (w) => container.render(w),
							invalidate: () => container.invalidate(),
							handleInput: (data) => {
								list.handleInput?.(data);
							},
						};
					},
				);

				if (!selectedIdx) return;

				const cp = checkpoints[parseInt(selectedIdx, 10)];
				if (!cp) return;

				// Ask for name
				const forkName =
					name ||
					(await ctx.ui.custom<string | null>((_tui, theme, _kb, done) => {
						// Simple input dialog
						const container = new Container();
						container.addChild(
							new Text(theme.fg("accent", theme.bold("Name the fork")), 1, 1),
						);
						container.addChild(
							new Text(
								theme.fg("dim", `From: ${formatSnapshot(cp.snapshot)}`),
								2,
								0,
							),
						);
						container.addChild(
							new Text(theme.fg("dim", "(Type name and press Enter)"), 2, 0),
						);
						let input = "";
						return {
							render: (w) => {
								const lines = container.render(w);
								lines.push(`  > ${input}_`);
								return lines;
							},
							invalidate: () => container.invalidate(),
							handleInput: (data) => {
								if (
									matchesKey(data, Key.escape) ||
									matchesKey(data, "ctrl+c")
								) {
									done(null);
								} else if (
									matchesKey(data, Key.enter) ||
									matchesKey(data, "return")
								) {
									done(input.trim() || null);
								} else if (matchesKey(data, Key.backspace)) {
									input = input.slice(0, -1);
								} else if (data.length === 1 && data.charCodeAt(0) >= 32) {
									input += data;
								}
							},
						};
					}));

				if (!forkName) return;

				try {
					const result = await createFork(cwd, cp.snapshot.revision, forkName);
					ctx.ui.notify(
						`Created ${result.type}: ${result.name} from ${result.fromRevision.slice(0, 8)}`,
						"info",
					);
				} catch (e: unknown) {
					ctx.ui.notify(e instanceof Error ? e.message : String(e), "error");
				}
				return;
			}

			// Direct invocation: /vcs-fork my-feature --from some-label
			let targetCp: SessionCheckpoint | undefined;

			// Try to find by label first
			targetCp = checkpoints.find((cp) => cp.label === fromRef);
			// Then by revision prefix
			if (!targetCp) {
				targetCp = checkpoints.find((cp) =>
					cp.snapshot.revision.startsWith(fromRef),
				);
			}

			if (!targetCp) {
				ctx.ui.notify(`Checkpoint not found: ${fromRef}`, "error");
				return;
			}

			try {
				const result = await createFork(cwd, targetCp.snapshot.revision, name);
				ctx.ui.notify(
					`Created ${result.type}: ${result.name} from ${result.fromRevision.slice(0, 8)}`,
					"info",
				);
			} catch (e: unknown) {
				ctx.ui.notify(e instanceof Error ? e.message : String(e), "error");
			}
		},
	});

	// /vcs-restore — Restore working directory to a checkpoint's revision
	pi.registerCommand("vcs-restore", {
		description: "Restore working directory to a checkpoint's VCS revision",
		handler: async (args, ctx) => {
			const cwd = getCwd();
			if (!hasVcs(cwd)) {
				ctx.ui.notify("No VCS detected", "error");
				return;
			}

			const checkpoints = getCheckpoints();
			const target = args.trim();

			if (!target) {
				// Show selector
				const items: SelectItem[] = checkpoints.map((cp, i) => ({
					value: String(i),
					label: cp.label || cp.entryId.slice(0, 8),
					description: formatSnapshot(cp.snapshot),
				}));

				const selected = await ctx.ui.custom<string | null>(
					(_tui, theme, _kb, done) => {
						const container = new Container();
						container.addChild(
							new Text(
								theme.fg("accent", theme.bold("Restore to checkpoint")),
								1,
								1,
							),
						);
						const list = new SelectList(items, Math.min(items.length, 10), {
							selectedPrefix: (t) => theme.fg("accent", t),
							selectedText: (t) => theme.fg("accent", t),
							description: (t) => theme.fg("muted", t),
							scrollInfo: (t) => theme.fg("dim", t),
							noMatch: (t) => theme.fg("dim", t),
						});
						list.onSelect = (item) => done(item.value);
						list.onCancel = () => done(null);
						container.addChild(list);
						container.addChild(
							new Text(
								theme.fg("dim", "↑↓ navigate • enter select • esc cancel"),
								1,
								0,
							),
						);
						return {
							render: (w) => container.render(w),
							invalidate: () => container.invalidate(),
							handleInput: (data) => {
								list.handleInput?.(data);
							},
						};
					},
				);

				if (!selected) return;
				const cp = checkpoints[parseInt(selected, 10)];
				if (!cp) return;

				try {
					restoreRevision(cwd, cp.snapshot.revision);
					ctx.ui.notify(
						`Restored to ${cp.snapshot.revision.slice(0, 8)}`,
						"info",
					);
				} catch (e: unknown) {
					ctx.ui.notify(e instanceof Error ? e.message : String(e), "error");
				}
				return;
			}

			// Direct invocation
			let cp = checkpoints.find((c) => c.label === target);
			if (!cp)
				cp = checkpoints.find((c) => c.snapshot.revision.startsWith(target));

			if (!cp) {
				ctx.ui.notify(`Checkpoint not found: ${target}`, "error");
				return;
			}

			try {
				restoreRevision(cwd, cp.snapshot.revision);
				ctx.ui.notify(
					`Restored to ${cp.snapshot.revision.slice(0, 8)}`,
					"info",
				);
			} catch (e: unknown) {
				ctx.ui.notify(e instanceof Error ? e.message : String(e), "error");
			}
		},
	});
}
