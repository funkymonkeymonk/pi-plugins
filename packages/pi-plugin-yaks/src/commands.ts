import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
	Container,
	Key,
	matchesKey,
	type SelectItem,
	SelectList,
	Text,
} from "@earendil-works/pi-tui";
import { YaksTreeComponent } from "./tui/yaks-tree.js";
import type { YakNode, YakRepo } from "./types.js";
import {
	getGitRemoteName,
	isYaksRepo,
	yxAdd,
	yxDone,
	yxList,
	yxStart,
	yxSync,
} from "./yx.js";

export function registerCommands(
	pi: ExtensionAPI,
	getRepos: () => YakRepo[],
	setRepos: (repos: YakRepo[]) => void,
	getCwd: () => string,
	refreshRepos: () => Promise<void>,
) {
	// /yaks - Interactive TUI tree view
	pi.registerCommand("yaks", {
		description: "Show interactive yaks tree view",
		handler: async (_args, ctx) => {
			if (!ctx.hasUI) {
				ctx.ui.notify("/yaks requires interactive mode", "error");
				return;
			}

			const repos = getRepos();
			if (repos.length === 0) {
				ctx.ui.notify("No active repos. Use /yak-repos add <path>", "warning");
				return;
			}

			// Load yaks for all repos
			const repoYaks = new Map<string, YakNode[]>();
			for (const repo of repos) {
				try {
					const yaks = await yxList(repo.path);
					repoYaks.set(repo.path, yaks);
				} catch (_e) {
					repoYaks.set(repo.path, []);
				}
			}

			await ctx.ui.custom<void>(
				(tui, theme, _kb, done) => {
					const component = new YaksTreeComponent(
						repos,
						repoYaks,
						theme,
						tui,
						done,
						async (action, repoPath, yakName) => {
							try {
								switch (action) {
									case "start":
										await yxStart(repoPath, yakName);
										ctx.ui.notify(`Started: ${yakName}`, "info");
										break;
									case "done":
										await yxDone(repoPath, yakName);
										ctx.ui.notify(`Done: ${yakName}`, "info");
										break;
									case "refresh": {
										const newRepoYaks = new Map<string, YakNode[]>();
										for (const r of getRepos()) {
											try {
												const yaks = await yxList(r.path);
												newRepoYaks.set(r.path, yaks);
											} catch {
												newRepoYaks.set(r.path, []);
											}
										}
										component.updateRepos(getRepos(), newRepoYaks);
										tui.requestRender();
										ctx.ui.notify("Refreshed", "info");
										return;
									}
									case "select":
										ctx.ui.notify(`${yakName} (${repoPath})`, "info");
										break;
								}
								// Refresh after action
								const newRepoYaks = new Map<string, YakNode[]>();
								for (const r of getRepos()) {
									try {
										const yaks = await yxList(r.path);
										newRepoYaks.set(r.path, yaks);
									} catch {
										newRepoYaks.set(r.path, []);
									}
								}
								component.updateRepos(getRepos(), newRepoYaks);
								tui.requestRender();
							} catch (e: unknown) {
								ctx.ui.notify(
									e instanceof Error ? e.message : String(e),
									"error",
								);
							}
						},
					);
					return component;
				},
				{
					overlay: true,
					overlayOptions: {
						anchor: "center",
						width: "90%",
						maxHeight: "90%",
					},
				},
			);
		},
	});

	// /yak-add <name> [--under <parent>]
	pi.registerCommand("yak-add", {
		description: "Add a new yak",
		getArgumentCompletions: (_prefix) => null,
		handler: async (args, ctx) => {
			const parts = args.trim().split(/\s+/);
			const underIdx = parts.indexOf("--under");
			let name: string;
			let under: string | undefined;

			if (underIdx >= 0) {
				name = parts.slice(0, underIdx).join(" ");
				under = parts.slice(underIdx + 1).join(" ");
			} else {
				name = args.trim();
			}

			if (!name) {
				ctx.ui.notify("Usage: /yak-add <name> [--under <parent>]", "error");
				return;
			}

			const cwd = getCwd();
			const repos = getRepos();
			const repo = repos[0]?.path || cwd;

			try {
				await yxAdd(repo, name, under);
				ctx.ui.notify(`Added yak: ${name}`, "info");
			} catch (e: unknown) {
				ctx.ui.notify(e instanceof Error ? e.message : String(e), "error");
			}
		},
	});

	// /yak-start <name>
	pi.registerCommand("yak-start", {
		description: "Start a yak (mark as wip)",
		handler: async (args, ctx) => {
			const name = args.trim();
			if (!name) {
				ctx.ui.notify("Usage: /yak-start <name>", "error");
				return;
			}
			const cwd = getCwd();
			const repos = getRepos();
			const repo = repos[0]?.path || cwd;

			try {
				await yxStart(repo, name);
				ctx.ui.notify(`Started: ${name}`, "info");
			} catch (e: unknown) {
				ctx.ui.notify(e instanceof Error ? e.message : String(e), "error");
			}
		},
	});

	// /yak-done <name>
	pi.registerCommand("yak-done", {
		description: "Mark a yak as done",
		handler: async (args, ctx) => {
			const name = args.trim();
			if (!name) {
				ctx.ui.notify("Usage: /yak-done <name>", "error");
				return;
			}
			const cwd = getCwd();
			const repos = getRepos();
			const repo = repos[0]?.path || cwd;

			try {
				await yxDone(repo, name);
				ctx.ui.notify(`Done: ${name}`, "info");
			} catch (e: unknown) {
				ctx.ui.notify(e instanceof Error ? e.message : String(e), "error");
			}
		},
	});

	// /yak-repos - Manage active repositories
	pi.registerCommand("yak-repos", {
		description: "Manage active yaks repositories (add, remove, list)",
		getArgumentCompletions: (prefix) => {
			const actions = ["add", "remove", "list", "sync"];
			const filtered = actions.filter((a) => a.startsWith(prefix));
			return filtered.length > 0
				? filtered.map((a) => ({ value: a, label: a }))
				: null;
		},
		handler: async (args, ctx) => {
			const parts = args.trim().split(/\s+/);
			const action = parts[0];

			if (!action || action === "list") {
				const repos = getRepos();
				if (repos.length === 0) {
					ctx.ui.notify("No active repos", "info");
					return;
				}
				const items = repos.map((r) => `${r.name} — ${r.path}`);
				await ctx.ui.custom<void>((tui, theme, _kb, done) => {
					const container = new Container();
					container.addChild(
						new Text(
							theme.fg("accent", theme.bold("Active Repositories")),
							1,
							1,
						),
					);
					for (const item of items) {
						container.addChild(new Text(theme.fg("text", item), 2, 0));
					}
					container.addChild(
						new Text(theme.fg("dim", "Press Esc to close"), 1, 1),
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
				});
				return;
			}

			if (action === "add") {
				const path = parts.slice(1).join(" ").trim() || getCwd();
				const repos = getRepos();
				if (repos.find((r) => r.path === path)) {
					ctx.ui.notify("Repo already active", "warning");
					return;
				}
				if (!(await isYaksRepo(path))) {
					ctx.ui.notify(`No yaks repo found at ${path}`, "error");
					return;
				}
				repos.push({ path, name: getGitRemoteName(path) });
				setRepos([...repos]);
				ctx.ui.notify(`Added repo: ${path}`, "info");
				return;
			}

			if (action === "remove") {
				const path = parts.slice(1).join(" ").trim();
				if (!path) {
					// Show selector
					const repos = getRepos();
					if (repos.length === 0) {
						ctx.ui.notify("No repos to remove", "info");
						return;
					}
					const items: SelectItem[] = repos.map((r) => ({
						value: r.path,
						label: r.name,
						description: r.path,
					}));
					const result = await ctx.ui.custom<string | null>(
						(_tui, theme, _kb, done) => {
							const container = new Container();
							container.addChild(
								new Text(
									theme.fg("accent", theme.bold("Remove Repository")),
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
					if (result) {
						const newRepos = repos.filter((r) => r.path !== result);
						setRepos(newRepos);
						ctx.ui.notify(`Removed repo`, "info");
					}
					return;
				}
				const newRepos = getRepos().filter(
					(r) => r.path !== path && r.name !== path,
				);
				setRepos(newRepos);
				ctx.ui.notify(`Removed repo`, "info");
				return;
			}

			if (action === "sync") {
				const repos = getRepos();
				for (const repo of repos) {
					try {
						await yxSync(repo.path);
					} catch (e: unknown) {
						ctx.ui.notify(
							`Sync failed for ${repo.name}: ${e instanceof Error ? e.message : String(e)}`,
							"error",
						);
					}
				}
				ctx.ui.notify("Sync complete", "info");
				return;
			}

			ctx.ui.notify("Usage: /yak-repos [add|remove|list|sync] [path]", "error");
		},
	});
}
