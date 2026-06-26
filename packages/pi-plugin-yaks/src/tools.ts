import { StringEnum } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import type { YakRepo } from "./types.js";
import {
	getGitRemoteName,
	isYaksRepo,
	yxAdd,
	yxContext,
	yxDone,
	yxList,
	yxMove,
	yxShow,
	yxStart,
	yxSync,
	yxTag,
} from "./yx.js";

const YAK_LIST_PARAMS = Type.Object({
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
	filter: Type.Optional(StringEnum(["done", "not-done"] as const)),
	format: Type.Optional(StringEnum(["tree", "json"] as const)),
});

const YAK_SHOW_PARAMS = Type.Object({
	name: Type.String({ description: "Yak name" }),
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
});

const YAK_ADD_PARAMS = Type.Object({
	name: Type.String({ description: "Yak name" }),
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
	under: Type.Optional(Type.String({ description: "Parent yak name" })),
});

const YAK_START_PARAMS = Type.Object({
	name: Type.String({ description: "Yak name" }),
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
});

const YAK_DONE_PARAMS = Type.Object({
	name: Type.String({ description: "Yak name" }),
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
});

const YAK_MOVE_PARAMS = Type.Object({
	name: Type.String({ description: "Yak name" }),
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
	under: Type.Optional(Type.String({ description: "Parent yak name" })),
	toRoot: Type.Optional(Type.Boolean({ description: "Move to root" })),
});

const YAK_TAG_PARAMS = Type.Object({
	name: Type.String({ description: "Yak name" }),
	tag: Type.String({ description: "Tag (include @ prefix)" }),
	action: StringEnum(["add", "rm"] as const),
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
});

const YAK_CONTEXT_PARAMS = Type.Object({
	name: Type.String({ description: "Yak name" }),
	text: Type.Optional(
		Type.String({ description: "Context text to write (omit to read)" }),
	),
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
});

const YAK_SYNC_PARAMS = Type.Object({
	repo: Type.Optional(
		Type.String({ description: "Path to git repo (defaults to cwd)" }),
	),
});

export function resolveRepo(repoPath: string | undefined, cwd: string): string {
	return repoPath || cwd;
}

export function formatYakTree(
	yaks: import("./types.js").YakNode[],
	indent = 0,
): string {
	const lines: string[] = [];
	for (const yak of yaks) {
		const prefix = "  ".repeat(indent);
		const state =
			yak.state === "done"
				? "✓"
				: yak.state === "wip"
					? "●"
					: yak.state === "blocked"
						? "⏸"
						: "○";
		lines.push(`${prefix}${state} ${yak.name}`);
		if (yak.children && yak.children.length > 0) {
			lines.push(...formatYakTree(yak.children, indent + 1).split("\n"));
		}
	}
	return lines.join("\n");
}

export function formatYakJson(yaks: import("./types.js").YakNode[]): string {
	return JSON.stringify(yaks, null, 2);
}

export function formatYakDetail(yak: import("./types.js").YakNode): string {
	const lines = [`Name: ${yak.name}`, `ID: ${yak.id}`, `State: ${yak.state}`];
	if (yak.context) lines.push(`Context:\n${yak.context}`);
	if (yak.tags?.length) lines.push(`Tags: ${yak.tags.join(", ")}`);
	if (yak.fields && Object.keys(yak.fields).length > 0)
		lines.push(`Fields: ${JSON.stringify(yak.fields)}`);
	if (yak.children?.length) {
		lines.push("Children:");
		lines.push(formatYakTree(yak.children, 1));
	}
	return lines.join("\n");
}

export function registerTools(
	pi: ExtensionAPI,
	getRepos: () => YakRepo[],
	getCwd: () => string,
	addRepo: (repo: YakRepo) => void,
) {
	pi.registerTool({
		name: "yak_list",
		label: "Yak List",
		description:
			"List yaks from the discovery tree. Use filter=not-done to see actionable work.",
		parameters: YAK_LIST_PARAMS,
		promptSnippet: "List yaks from the yaks discovery tree",
		promptGuidelines: [
			"Use yak_list when the user asks what work is available or what is blocked.",
			"Use filter=not-done to see actionable yaks.",
			"Use format=json when you need to process the tree programmatically.",
		],

		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);

			// Auto-add repo if it's new and valid
			if (await isYaksRepo(repo)) {
				const repos = getRepos();
				if (!repos.find((r) => r.path === repo)) {
					addRepo({ path: repo, name: getGitRemoteName(repo) });
				}
			}

			const yaks = await yxList(repo, params.filter);

			if (params.format === "json") {
				return {
					content: [{ type: "text", text: formatYakJson(yaks) }],
					details: { repo, yaks },
				};
			}

			const treeText = formatYakTree(yaks);
			return {
				content: [
					{
						type: "text",
						text: treeText || "No yaks found.",
					},
				],
				details: { repo, yaks },
			};
		},

		renderResult(result, { expanded }, theme, _context) {
			const details = result.details as
				| { repo: string; yaks: import("./types.js").YakNode[] }
				| undefined;
			if (!details) return new Text("", 0, 0);

			const yaks = details.yaks;
			if (yaks.length === 0) {
				return new Text(theme.fg("dim", "No yaks"), 0, 0);
			}

			if (!expanded) {
				const todo = yaks.filter((y) => y.state === "todo").length;
				const wip = yaks.filter((y) => y.state === "wip").length;
				const done = yaks.filter((y) => y.state === "done").length;
				const blocked = yaks.filter((y) => y.state === "blocked").length;
				return new Text(
					theme.fg("muted", `${yaks.length} yaks: `) +
						theme.fg("dim", `${todo} todo`) +
						theme.fg("success", ` ${wip} wip`) +
						theme.fg("warning", ` ${blocked} blocked`) +
						theme.fg("dim", ` ${done} done`),
					0,
					0,
				);
			}

			return new Text(
				formatYakTree(yaks).split("\n").slice(0, 20).join("\n") +
					(yaks.length > 20 ? `\n${theme.fg("dim", "...")}` : ""),
				0,
				0,
			);
		},
	});

	pi.registerTool({
		name: "yak_show",
		label: "Yak Show",
		description: "Show details of a specific yak",
		parameters: YAK_SHOW_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			const yak = await yxShow(repo, params.name);
			return {
				content: [{ type: "text", text: formatYakDetail(yak) }],
				details: { repo, yak },
			};
		},
	});

	pi.registerTool({
		name: "yak_add",
		label: "Yak Add",
		description: "Add a new yak to the discovery tree",
		parameters: YAK_ADD_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			await yxAdd(repo, params.name, params.under);
			return {
				content: [{ type: "text", text: `Added yak: ${params.name}` }],
				details: { repo, name: params.name, under: params.under },
			};
		},
	});

	pi.registerTool({
		name: "yak_start",
		label: "Yak Start",
		description: "Claim a yak and mark it as wip",
		parameters: YAK_START_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			await yxStart(repo, params.name);
			return {
				content: [{ type: "text", text: `Started yak: ${params.name}` }],
				details: { repo, name: params.name },
			};
		},
	});

	pi.registerTool({
		name: "yak_done",
		label: "Yak Done",
		description: "Mark a yak as done",
		parameters: YAK_DONE_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			await yxDone(repo, params.name);
			return {
				content: [{ type: "text", text: `Marked done: ${params.name}` }],
				details: { repo, name: params.name },
			};
		},
	});

	pi.registerTool({
		name: "yak_move",
		label: "Yak Move",
		description: "Move a yak in the discovery tree",
		parameters: YAK_MOVE_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			await yxMove(repo, params.name, params.under, params.toRoot);
			return {
				content: [{ type: "text", text: `Moved yak: ${params.name}` }],
				details: {
					repo,
					name: params.name,
					under: params.under,
					toRoot: params.toRoot,
				},
			};
		},
	});

	pi.registerTool({
		name: "yak_tag",
		label: "Yak Tag",
		description: "Add or remove a tag on a yak",
		parameters: YAK_TAG_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			await yxTag(repo, params.name, params.tag, params.action);
			return {
				content: [
					{
						type: "text",
						text: `${params.action === "add" ? "Added" : "Removed"} tag ${params.tag} on ${params.name}`,
					},
				],
				details: {
					repo,
					name: params.name,
					tag: params.tag,
					action: params.action,
				},
			};
		},
	});

	pi.registerTool({
		name: "yak_context",
		label: "Yak Context",
		description: "Read or write yak context",
		parameters: YAK_CONTEXT_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			const result = await yxContext(repo, params.name, params.text);
			return {
				content: [{ type: "text", text: result }],
				details: { repo, name: params.name, text: params.text },
			};
		},
	});

	pi.registerTool({
		name: "yak_sync",
		label: "Yak Sync",
		description: "Sync yaks with the remote repository",
		parameters: YAK_SYNC_PARAMS,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const repo = resolveRepo(params.repo, cwd);
			await yxSync(repo);
			return {
				content: [{ type: "text", text: "Synced yaks" }],
				details: { repo },
			};
		},
	});
}
