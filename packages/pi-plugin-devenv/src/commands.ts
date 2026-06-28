import type {
	ExtensionAPI,
	ExtensionCommandContext,
} from "@earendil-works/pi-coding-agent";
import {
	Container,
	Key,
	matchesKey,
	type SelectItem,
	SelectList,
	Text,
} from "@earendil-works/pi-tui";
import { devenvInfo, devenvTasksList, devenvTasksRun } from "./devenv.js";
import type { DevenvProject } from "./types.js";

interface TaskInfo {
	name: string;
	description?: string;
	depth: number;
}

function parseTasks(listOutput: string): TaskInfo[] {
	const tasks: TaskInfo[] = [];
	const lines = listOutput.split("\n");
	for (const line of lines) {
		const match = line.match(/^(?:[│\s]+)*(?:├── |└── )(.+)$/);
		if (match) {
			const name = match[1].trim();
			const depth = (line.match(/[│]/g) || []).length;
			tasks.push({ name, depth });
		}
	}
	return tasks;
}

function parseTaskDescriptions(infoOutput: string): Map<string, string> {
	const descriptions = new Map<string, string>();
	const lines = infoOutput.split("\n");
	let inTasksSection = false;
	for (const line of lines) {
		if (line.startsWith("# tasks")) {
			inTasksSection = true;
			continue;
		}
		if (inTasksSection) {
			if (line.startsWith("# ")) break;
			if (line.startsWith("- ")) {
				const colonIdx = line.indexOf(": ");
				if (colonIdx > 2) {
					const name = line.slice(2, colonIdx);
					const desc = line.slice(colonIdx + 2).trim();
					if (desc && desc !== "(no command)") {
						descriptions.set(name, desc);
					}
				}
			}
		}
	}
	return descriptions;
}

export function registerCommands(
	pi: ExtensionAPI,
	getProjects: () => DevenvProject[],
	getCwd: () => string,
) {
	pi.registerCommand("devenv-task", {
		description: "View, navigate, and select a devenv task to run",
		getArgumentCompletions: (_prefix) => null,
		handler: async (args, ctx) => {
			const cwd = getCwd();
			const projects = getProjects();
			const projectPath = projects[0]?.path || cwd;

			// Parse optional flags from args
			const argParts = args.trim().split(/\s+/).filter(Boolean);
			let excludeFromContext =
				argParts.includes("--exclude") || argParts.includes("-x");
			const filterQuery = argParts
				.filter((a) => !a.startsWith("-"))
				.join(" ")
				.trim();

			// Fetch tasks
			let tasks: TaskInfo[];
			let descriptions: Map<string, string>;
			try {
				const [listResult, infoResult] = await Promise.all([
					devenvTasksList(projectPath),
					devenvInfo(projectPath).catch(() => ({
						exitCode: -1,
						stdout: "",
						stderr: "",
						outputFilePath: "",
					})),
				]);
				tasks = parseTasks(listResult.stdout);
				descriptions = parseTaskDescriptions(
					infoResult.exitCode === 0 ? infoResult.stdout : "",
				);
			} catch (e: unknown) {
				ctx.ui.notify(`Failed to list tasks: ${(e as Error).message}`, "error");
				return;
			}

			if (tasks.length === 0) {
				ctx.ui.notify("No devenv tasks found", "warning");
				return;
			}

			// Apply filter if provided
			if (filterQuery) {
				tasks = tasks.filter((t) =>
					t.name.toLowerCase().includes(filterQuery.toLowerCase()),
				);
				if (tasks.length === 0) {
					ctx.ui.notify(`No tasks match "${filterQuery}"`, "warning");
					return;
				}
			}

			// If only one task matches a filter query, run it directly
			if (tasks.length === 1 && filterQuery) {
				await runTask(pi, ctx, projectPath, tasks[0].name, excludeFromContext);
				return;
			}

			// Show interactive picker — synchronous onSelect, capture choice
			let selectedTask: string | null = null;
			let selectedExclude = excludeFromContext;

			await ctx.ui.custom<void>(
				(_tui, theme, _kb, done) => {
					const container = new Container();

					// Header
					container.addChild(
						new Text(theme.fg("accent", theme.bold("Devenv Tasks")), 1, 1),
					);
					container.addChild(
						new Text(
							theme.fg(
								"muted",
								`Project: ${projectPath.split("/").pop() || projectPath}  |  `,
							) +
								(selectedExclude
									? theme.fg("warning", "⦿ excluded from context")
									: theme.fg("success", "◉ included in context")),
							2,
							0,
						),
					);
					container.addChild(new Text("", 0, 0));

					const items: SelectItem[] = tasks.map((t) => ({
						value: t.name,
						label: "  ".repeat(t.depth) + t.name,
						description: descriptions.get(t.name) || undefined,
					}));

					const list = new SelectList(items, Math.min(items.length, 15), {
						selectedPrefix: (t) => theme.fg("accent", t),
						selectedText: (t) => theme.fg("accent", t),
						description: (t) => theme.fg("muted", t),
						scrollInfo: (t) => theme.fg("muted", t),
						noMatch: (t) => theme.fg("dim", t),
					});

					// CRITICAL: synchronous callback — just capture and close
					list.onSelect = (item) => {
						selectedTask = item.value;
						selectedExclude = excludeFromContext;
						done();
					};
					list.onCancel = () => done();

					container.addChild(list);
					container.addChild(new Text("", 0, 0));
					container.addChild(
						new Text(
							theme.fg(
								"dim",
								"↑↓ navigate • enter run • x toggle context • esc cancel",
							),
							1,
							0,
						),
					);

					return {
						render: (w) => container.render(w),
						invalidate: () => container.invalidate(),
						handleInput: (data) => {
							if (matchesKey(data, Key.escape) || matchesKey(data, "ctrl+c")) {
								done();
							} else if (data === "x" || data === "X") {
								excludeFromContext = !excludeFromContext;
								container.invalidate();
							} else {
								list.handleInput?.(data);
							}
						},
					};
				},
				{
					overlay: true,
					overlayOptions: {
						anchor: "center",
						width: "80%",
						maxHeight: "80%",
					},
				},
			);

			// Overlay is closed — now execute
			if (selectedTask) {
				await runTask(pi, ctx, projectPath, selectedTask, selectedExclude);
			}
		},
	});
}

async function runTask(
	pi: ExtensionAPI,
	ctx: ExtensionCommandContext,
	projectPath: string,
	taskName: string,
	excludeFromContext: boolean,
): Promise<void> {
	if (excludeFromContext) {
		// Silent mode — run directly, don't show full output
		ctx.ui.notify(`Running: ${taskName}…`, "info");
		const result = await devenvTasksRun(projectPath, taskName);
		const lastLine =
			result.stdout
				.split("\n")
				.filter((l) => l.trim())
				.pop() || "done";
		if (result.exitCode === 0) {
			ctx.ui.notify(`✓ ${taskName}: ${lastLine.slice(0, 80)}`, "info");
		} else {
			ctx.ui.notify(
				`✗ ${taskName}: exit ${result.exitCode}. See ${result.outputFilePath}`,
				"error",
			);
		}
		return;
	}

	// Route through the agent so the task runs as a proper tool call in chat.
	// The LLM sees the message, invokes devenv_tasks_run, and output streams
	// into the conversation exactly like a shell tool call.
	ctx.ui.notify(`Queueing task: ${taskName}`, "info");
	pi.sendUserMessage(`Run devenv task "${taskName}"`, {
		deliverAs: "followUp",
	});
}
