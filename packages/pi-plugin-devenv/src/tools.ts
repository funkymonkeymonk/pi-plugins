import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import type { DevenvResult } from "./devenv.js";
import {
	devenvBuild,
	devenvDown,
	devenvGc,
	devenvInfo,
	devenvProcessesList,
	devenvProcessesLogs,
	devenvProcessesRestart,
	devenvProcessesStart,
	devenvProcessesStop,
	devenvTasksList,
	devenvTasksRun,
	devenvTest,
	devenvUp,
	devenvUpdate,
	isDevenvProject,
} from "./devenv.js";
import type { DevenvProject } from "./types.js";

const PROJECT_PARAM = Type.Optional(
	Type.String({ description: "Path to devenv project (defaults to cwd)" }),
);

const DEVENV_INFO_PARAMS = Type.Object({
	project: PROJECT_PARAM,
});

const DEVENV_TASKS_LIST_PARAMS = Type.Object({
	project: PROJECT_PARAM,
});

const DEVENV_TASKS_RUN_PARAMS = Type.Object({
	task: Type.String({ description: "Task name to run" }),
	project: PROJECT_PARAM,
});

const DEVENV_TEST_PARAMS = Type.Object({
	project: PROJECT_PARAM,
});

const DEVENV_BUILD_PARAMS = Type.Object({
	attribute: Type.Optional(
		Type.String({
			description: "Attribute to build (e.g., 'packages.default')",
		}),
	),
	project: PROJECT_PARAM,
});

const DEVENV_UP_PARAMS = Type.Object({
	detached: Type.Optional(
		Type.Boolean({ description: "Start in background (-d)" }),
	),
	project: PROJECT_PARAM,
});

const DEVENV_DOWN_PARAMS = Type.Object({
	project: PROJECT_PARAM,
});

const DEVENV_PROCESSES_LIST_PARAMS = Type.Object({
	project: PROJECT_PARAM,
});

const DEVENV_PROCESSES_START_PARAMS = Type.Object({
	name: Type.Optional(
		Type.String({ description: "Process name (omit to start all)" }),
	),
	project: PROJECT_PARAM,
});

const DEVENV_PROCESSES_STOP_PARAMS = Type.Object({
	name: Type.Optional(
		Type.String({ description: "Process name (omit to stop all)" }),
	),
	project: PROJECT_PARAM,
});

const DEVENV_PROCESSES_RESTART_PARAMS = Type.Object({
	name: Type.String({ description: "Process name to restart" }),
	project: PROJECT_PARAM,
});

const DEVENV_PROCESSES_LOGS_PARAMS = Type.Object({
	name: Type.String({ description: "Process name" }),
	project: PROJECT_PARAM,
});

const DEVENV_UPDATE_PARAMS = Type.Object({
	project: PROJECT_PARAM,
});

const DEVENV_GC_PARAMS = Type.Object({
	project: PROJECT_PARAM,
});

/**
 * Build tool content from a devenv result.
 *
 * On success (exit 0) returns stdout plus a reference to the temp log file.
 * On failure includes exit code, stderr preview, and the output file path
 * so agents can read full I/O on demand.
 */
export function buildContent(
	result: DevenvResult,
	label: string,
): Array<{ type: "text"; text: string }> {
	const logLine = `\n[full output: read ${result.outputFilePath}]`;

	if (result.exitCode === 0) {
		const text = result.stdout ? result.stdout + logLine : logLine.trimStart();
		return [{ type: "text", text }];
	}

	const preview = result.stderr.trim().slice(0, 500);
	return [
		{
			type: "text",
			text:
				`${label} failed (exit ${result.exitCode}).\n` +
				(preview ? `stderr:\n${preview}\n` : "") +
				`Full output (stdout + stderr): read ${result.outputFilePath}`,
		},
	];
}

function firstText(result: {
	content?: Array<{ type: string; text?: string }>;
}): string {
	const item = result.content?.[0];
	return item && item.type === "text" ? (item.text ?? "") : "";
}

export function resolveProject(
	projectPath: string | undefined,
	cwd: string,
): string {
	return projectPath || cwd;
}

export function registerTools(
	pi: ExtensionAPI,
	getProjects: () => DevenvProject[],
	getCwd: () => string,
	addProject: (project: DevenvProject) => void,
) {
	pi.registerTool({
		name: "devenv_info",
		label: "Devenv Info",
		description:
			"Show information about the devenv environment: packages, scripts, tasks, env vars, and inputs.",
		parameters: DEVENV_INFO_PARAMS,
		promptSnippet: "Show devenv environment info",
		promptGuidelines: [
			"Use devenv_info when the user asks about the current devenv setup.",
			"This shows packages, scripts, tasks, env vars, and inputs.",
		],
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			if (await isDevenvProject(project)) {
				const projects = getProjects();
				if (!projects.find((p) => p.path === project)) {
					addProject({
						path: project,
						name: project.split("/").pop() || project,
					});
				}
			}
			const result = await devenvInfo(project);
			return {
				content: buildContent(result, "devenv info"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
		renderResult(result, { expanded }, theme, _context) {
			const details = result.details as
				| { project: string; exitCode: number; outputFilePath: string }
				| undefined;
			if (!details) return new Text("", 0, 0);
			const label =
				details.exitCode === 0
					? theme.fg("success", "✓ devenv info")
					: theme.fg("error", `✗ devenv info (exit ${details.exitCode})`);
			if (!expanded) {
				return new Text(
					label + theme.fg("dim", `  log: ${details.outputFilePath}`),
					0,
					0,
				);
			}
			return new Text(firstText(result), 0, 0);
		},
	});

	pi.registerTool({
		name: "devenv_tasks_list",
		label: "Devenv Tasks List",
		description: "List all available devenv tasks.",
		parameters: DEVENV_TASKS_LIST_PARAMS,
		promptSnippet: "List devenv tasks",
		promptGuidelines: [
			"Use devenv_tasks_list when the user wants to see what tasks are defined.",
		],
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvTasksList(project);
			return {
				content: buildContent(result, "devenv tasks list"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_tasks_run",
		label: "Devenv Tasks Run",
		description:
			"Run a devenv task by name (e.g., 'check:lint', 'test', custom tasks).",
		parameters: DEVENV_TASKS_RUN_PARAMS,
		promptSnippet: "Run devenv task",
		promptGuidelines: [
			"Use devenv_tasks_run to execute a named task from devenv.nix.",
			"Common tasks: check:lint, test, build, pi:dev, etc.",
			"Run devenv_tasks_list first if you're unsure what tasks exist.",
		],
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvTasksRun(project, params.task);
			return {
				content: buildContent(result, `devenv tasks run ${params.task}`),
				details: {
					project,
					task: params.task,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
		renderResult(result, { expanded }, theme, _context) {
			const details = result.details as
				| {
						project: string;
						task: string;
						exitCode: number;
						outputFilePath: string;
				  }
				| undefined;
			if (!details) return new Text("", 0, 0);
			if (!expanded) {
				const status =
					details.exitCode === 0
						? theme.fg("success", `✓ ${details.task}`)
						: theme.fg("error", `✗ ${details.task} (exit ${details.exitCode})`);
				const text = firstText(result) || `Ran ${details.task}`;
				const firstLine = text.split("\n").find((l) => l.trim()) ?? "";
				return new Text(
					status + theme.fg("muted", `  ${firstLine.slice(0, 60)}`),
					0,
					0,
				);
			}
			return new Text(firstText(result), 0, 0);
		},
	});

	pi.registerTool({
		name: "devenv_test",
		label: "Devenv Test",
		description: "Run devenv tests defined in the enterTest script.",
		parameters: DEVENV_TEST_PARAMS,
		promptSnippet: "Run devenv tests",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvTest(project);
			return {
				content: buildContent(result, "devenv test"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_build",
		label: "Devenv Build",
		description: "Build the devenv environment or a specific attribute.",
		parameters: DEVENV_BUILD_PARAMS,
		promptSnippet: "Build devenv environment",
		promptGuidelines: [
			"Use devenv_build to build the environment or specific attributes.",
			"Without an attribute, builds the full shell environment.",
		],
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvBuild(project, params.attribute);
			return {
				content: buildContent(result, "devenv build"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_up",
		label: "Devenv Up",
		description:
			"Start devenv processes. Use detached=true to run in background.",
		parameters: DEVENV_UP_PARAMS,
		promptSnippet: "Start devenv processes",
		promptGuidelines: [
			"Use devenv_up to start processes defined in devenv.nix.",
			"Set detached=true (default) to start in background so you can continue working.",
			"Set detached=false to run in foreground (blocks until stopped).",
		],
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const detached = params.detached ?? true;
			const result = await devenvUp(project, detached);
			return {
				content: buildContent(result, "devenv up"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_down",
		label: "Devenv Down",
		description: "Stop all devenv background processes.",
		parameters: DEVENV_DOWN_PARAMS,
		promptSnippet: "Stop devenv processes",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvDown(project);
			return {
				content: buildContent(result, "devenv down"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_processes_list",
		label: "Devenv Processes List",
		description: "List all managed processes and their status.",
		parameters: DEVENV_PROCESSES_LIST_PARAMS,
		promptSnippet: "List devenv processes",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvProcessesList(project);
			return {
				content: buildContent(result, "devenv processes list"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_processes_start",
		label: "Devenv Processes Start",
		description: "Start a specific process or all processes.",
		parameters: DEVENV_PROCESSES_START_PARAMS,
		promptSnippet: "Start devenv process",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvProcessesStart(project, params.name);
			return {
				content: buildContent(result, "devenv processes start"),
				details: {
					project,
					name: params.name,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_processes_stop",
		label: "Devenv Processes Stop",
		description: "Stop a specific process or all processes.",
		parameters: DEVENV_PROCESSES_STOP_PARAMS,
		promptSnippet: "Stop devenv process",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvProcessesStop(project, params.name);
			return {
				content: buildContent(result, "devenv processes stop"),
				details: {
					project,
					name: params.name,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_processes_restart",
		label: "Devenv Processes Restart",
		description: "Restart a specific process.",
		parameters: DEVENV_PROCESSES_RESTART_PARAMS,
		promptSnippet: "Restart devenv process",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvProcessesRestart(project, params.name);
			return {
				content: buildContent(result, "devenv processes restart"),
				details: {
					project,
					name: params.name,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_processes_logs",
		label: "Devenv Processes Logs",
		description: "Get logs for a specific process.",
		parameters: DEVENV_PROCESSES_LOGS_PARAMS,
		promptSnippet: "Get devenv process logs",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvProcessesLogs(project, params.name);
			return {
				content: buildContent(result, "devenv processes logs"),
				details: {
					project,
					name: params.name,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_update",
		label: "Devenv Update",
		description: "Update devenv.lock from devenv.yaml inputs.",
		parameters: DEVENV_UPDATE_PARAMS,
		promptSnippet: "Update devenv inputs",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvUpdate(project);
			return {
				content: buildContent(result, "devenv update"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});

	pi.registerTool({
		name: "devenv_gc",
		label: "Devenv GC",
		description: "Delete previous shell generations to free disk space.",
		parameters: DEVENV_GC_PARAMS,
		promptSnippet: "Run devenv garbage collection",
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const project = resolveProject(params.project, cwd);
			const result = await devenvGc(project);
			return {
				content: buildContent(result, "devenv gc"),
				details: {
					project,
					exitCode: result.exitCode,
					outputFilePath: result.outputFilePath,
				},
			};
		},
	});
}
