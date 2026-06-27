import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
	Container,
	Key,
	matchesKey,
	type SelectItem,
	SelectList,
	Text,
} from "@earendil-works/pi-tui";
import {
	addRepoToList,
	formatRepoList,
	getRepoCompletions,
	parseRemoveArg,
	removeRepoFromList,
	repoDisplayName,
	resolveAddPath,
} from "./commands-logic.js";
import { RepoBrowserComponent } from "./tui/browser.js";
import type { RegisteredRepo } from "./types.js";

export interface CommandDeps {
	getRepos: () => RegisteredRepo[];
	setRepos: (repos: RegisteredRepo[]) => void;
	getCwd: () => string;
}

export function registerCommands(pi: ExtensionAPI, deps: CommandDeps) {
	const { getRepos, setRepos, getCwd } = deps;

	// /repos - Interactive browser
	pi.registerCommand("repos", {
		description: "Open interactive repo/directory browser",
		handler: async (_args, ctx) => {
			if (!ctx.hasUI) {
				ctx.ui.notify("/repos requires interactive mode", "error");
				return;
			}

			const startPath = getCwd();

			await ctx.ui.custom<void>(
				(tui, theme, _kb, done) => {
					const browser = new RepoBrowserComponent(
						startPath,
						getRepos(),
						theme,
						tui,
						{
							onAdd: async (path) => {
								const { repos: next, result } = await addRepoToList(
									path,
									getRepos(),
								);
								if (result.success) {
									setRepos(next);
									browser.updateRegisteredPaths(getRepos().map((r) => r.path));
									ctx.ui.notify(`Added: ${result.repo?.name}`, "info");
								} else {
									ctx.ui.notify(result.message ?? "Failed to add", "warning");
								}
							},
							onRemove: (path) => {
								const { repos: next, result } = removeRepoFromList(
									path,
									getRepos(),
								);
								if (result.success) {
									setRepos(next);
									browser.updateRegisteredPaths(getRepos().map((r) => r.path));
									ctx.ui.notify("Removed from context", "info");
								}
							},
							onClose: () => done(),
							onNavigate: () => {},
						},
					);

					return {
						render: (width) => browser.render(width),
						invalidate: () => browser.invalidate(),
						handleInput: (data) => browser.handleInput(data),
					};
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

	// /repos-add <path>
	pi.registerCommand("repos-add", {
		description: "Add a repo/directory to the active context",
		getArgumentCompletions: () => null,
		handler: async (args, ctx) => {
			const path = resolveAddPath(args, getCwd());
			const { repos: next, result } = await addRepoToList(path, getRepos());
			if (result.success && result.repo) {
				setRepos(next);
				ctx.ui.notify(`Added repo: ${repoDisplayName(result.repo)}`, "info");
			} else {
				ctx.ui.notify(result.message ?? "Failed to add repo", "error");
			}
		},
	});

	// /repos-remove [path|name]
	pi.registerCommand("repos-remove", {
		description: "Remove a repo from the active context",
		getArgumentCompletions: (prefix) => {
			const items = getRepoCompletions(prefix, getRepos());
			return items.length > 0 ? items : null;
		},
		handler: async (args, ctx) => {
			const target = parseRemoveArg(args);

			if (!target) {
				// Interactive selector
				const repos = getRepos();
				if (repos.length === 0) {
					ctx.ui.notify("No active repos", "info");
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
							noMatch: (t) => theme.fg("warning", t),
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
					const { repos: next } = removeRepoFromList(result, getRepos());
					setRepos(next);
					ctx.ui.notify("Removed repo", "info");
				}
				return;
			}

			const { repos: next, result } = removeRepoFromList(target, getRepos());
			if (result.success) {
				setRepos(next);
				ctx.ui.notify("Removed repo", "info");
			} else {
				ctx.ui.notify(result.message ?? "Failed to remove", "error");
			}
		},
	});

	// /repos-list
	pi.registerCommand("repos-list", {
		description: "List active repos in context",
		handler: async (_args, ctx) => {
			const repos = getRepos();
			const lines = formatRepoList(repos);

			if (!ctx.hasUI) {
				for (const line of lines) {
					console.log(line);
				}
				return;
			}

			await ctx.ui.custom<void>((_tui, theme, _kb, done) => {
				const container = new Container();
				container.addChild(
					new Text(theme.fg("accent", theme.bold("Active Repositories")), 1, 1),
				);
				for (const line of lines) {
					container.addChild(
						new Text(line.replace("—", `${theme.fg("dim", "—")}`), 2, 0),
					);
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
		},
	});

	// /repos-clear
	pi.registerCommand("repos-clear", {
		description: "Clear all repos from the active context",
		handler: async (_args, ctx) => {
			const ok = await ctx.ui.confirm(
				"Clear context?",
				"Remove all active repos?",
			);
			if (ok) {
				setRepos([]);
				ctx.ui.notify("Cleared active repos", "info");
			}
		},
	});
}
