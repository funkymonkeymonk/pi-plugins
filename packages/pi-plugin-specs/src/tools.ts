import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import { resolveSpecConfig } from "./config.js";
import { isSpecFile } from "./plan-mode.js";
import { getTemplate, listTemplates } from "./templates.js";
import type { SpecsConfig } from "./types.js";

const SPEC_CREATE_PARAMS = Type.Object({
	template: Type.String({
		description:
			"Template name (spec-kit, spec-kit-plan, spec-kit-tasks, openspec, openspec-proposal, openspec-design, openspec-tasks, kiro, kiro-design, kiro-tasks, constitution)",
	}),
	title: Type.String({ description: "Spec title / feature name" }),
	description: Type.Optional(
		Type.String({ description: "Short description of the spec" }),
	),
	path: Type.Optional(
		Type.String({
			description: "Relative file path (defaults to specDir/title.md)",
		}),
	),
});

const SPEC_LIST_PARAMS = Type.Object({
	directory: Type.Optional(
		Type.String({ description: "Directory to scan (defaults to specDir)" }),
	),
});

function resolveSpecDir(cwd: string, config: SpecsConfig): string {
	const { resolve } = require("node:path");
	return resolve(cwd, config.specDir);
}

function getDefaultPathForTemplate(
	config: SpecsConfig,
	templateName: string,
	title: string,
): string {
	const template = getTemplate(templateName);
	const ext = template?.extensions[0] ?? ".md";
	const slug = title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "_")
		.replace(/^_+|_+$/g, "");
	const { join } = require("node:path");
	return join(config.specDir, `${slug}${ext}`);
}

export function registerSpecTools(
	pi: ExtensionAPI,
	getCwd: () => string,
	isPlanModeEnabled: () => boolean,
) {
	pi.registerTool({
		name: "spec_create",
		label: "Spec Create",
		description:
			"Create a new AI spec-driven development artifact from a template. Templates: spec-kit (feature spec), spec-kit-plan (implementation plan), spec-kit-tasks (phased task list), openspec (domain spec), openspec-proposal, openspec-design, openspec-tasks, kiro (requirements), kiro-design, kiro-tasks, constitution. Respects planning mode rules.",
		parameters: SPEC_CREATE_PARAMS,
		promptSnippet: "Create a new AI spec-driven development artifact",
		promptGuidelines: [
			"Use spec_create when the user wants to write a spec, plan, design, or task list before implementation.",
			"Prefer creating specs before code in planning mode.",
			"Default location is the configured specDir.",
			"Available frameworks: Spec Kit (GitHub), OpenSpec (Fission-AI), Kiro.",
		],

		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const config = resolveSpecConfig(cwd);

			if (!config.templates.includes(params.template)) {
				return {
					content: [
						{
							type: "text",
							text: `Template "${params.template}" is not enabled. Enabled templates: ${config.templates.join(", ")}`,
						},
					],
					isError: true,
					details: { available: config.templates },
				};
			}

			const template = getTemplate(params.template);
			if (!template) {
				return {
					content: [
						{
							type: "text",
							text: `Unknown template: ${params.template}`,
						},
					],
					isError: true,
					details: {},
				};
			}

			const filePath =
				params.path ??
				getDefaultPathForTemplate(config, params.template, params.title);
			const fullPath = require("node:path").resolve(cwd, filePath);

			// In plan mode, verify the target is a spec file
			if (isPlanModeEnabled()) {
				const relativePath =
					require("node:path").relative(cwd, fullPath) || filePath;
				if (!isSpecFile(relativePath, config)) {
					return {
						content: [
							{
								type: "text",
								text: `Blocked: plan mode only allows writing spec files. "${relativePath}" does not match allowed patterns.`,
							},
						],
						isError: true,
						details: { path: relativePath, config },
					};
				}
			}

			const fs = require("node:fs");
			const path = require("node:path");

			// Ensure directory exists
			const dir = path.dirname(fullPath);
			if (!fs.existsSync(dir)) {
				fs.mkdirSync(dir, { recursive: true });
			}

			const content = template.render(params.title, params.description);
			fs.writeFileSync(fullPath, content, "utf-8");

			return {
				content: [
					{
						type: "text",
						text: `Created spec: ${filePath}\n\n${content}`,
					},
				],
				details: { path: filePath, template: params.template },
			};
		},

		renderResult(result, { expanded }, theme, _context) {
			const details = result.details as
				| { path?: string; template?: string }
				| undefined;
			if (!details?.path) {
				return new Text(theme.fg("dim", "No spec created"), 0, 0);
			}

			if (!expanded) {
				return new Text(
					theme.fg("muted", "Spec: ") +
						theme.fg("accent", details.path) +
						theme.fg("dim", ` (${details.template})`),
					0,
					0,
				);
			}

			const textBlock = result.content[0];
			const text = textBlock?.type === "text" ? textBlock.text : "";
			return new Text(theme.fg("text", text), 0, 0);
		},
	});

	pi.registerTool({
		name: "spec_list",
		label: "Spec List",
		description:
			"List existing spec files in the spec directory or project. Matches AI-SDD artifacts (spec.md, plan.md, tasks.md, proposal.md, design.md, requirements.md, constitution.md, config.yaml).",
		parameters: SPEC_LIST_PARAMS,
		promptSnippet: "List existing AI spec-driven development artifacts",
		promptGuidelines: [
			"Use spec_list to see what specs already exist before creating new ones.",
			"Defaults to the configured specDir.",
			"Also scans openspec/ directories when configured.",
		],

		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const cwd = getCwd();
			const config = resolveSpecConfig(cwd);
			const specDir = params.directory
				? require("node:path").resolve(cwd, params.directory)
				: resolveSpecDir(cwd, config);

			const fs = require("node:fs");
			const path = require("node:path");

			const specs: string[] = [];
			const specDirRel = path.relative(cwd, specDir);
			function scan(dir: string, prefix = "") {
				if (!fs.existsSync(dir)) return;
				const entries = fs.readdirSync(dir, { withFileTypes: true });
				for (const entry of entries) {
					const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
					if (entry.isDirectory()) {
						scan(path.join(dir, entry.name), rel);
					} else {
						// Build path relative to cwd for pattern matching
						const cwdRel = specDirRel ? `${specDirRel}/${rel}` : rel;
						if (isSpecFile(cwdRel, config)) {
							specs.push(rel);
						}
					}
				}
			}

			scan(specDir);

			const text =
				specs.length > 0
					? specs.join("\n")
					: `No spec files found in ${config.specDir}.`;

			return {
				content: [{ type: "text", text }],
				details: { directory: specDir, specs },
			};
		},

		renderResult(result, { expanded }, theme, _context) {
			const details = result.details as
				| { specs?: string[]; directory?: string }
				| undefined;
			const count = details?.specs?.length ?? 0;

			if (!expanded) {
				return new Text(
					theme.fg("muted", "Specs: ") +
						theme.fg("accent", `${count}`) +
						theme.fg("dim", ` in ${details?.directory ?? "spec dir"}`),
					0,
					0,
				);
			}

			const textBlock2 = result.content[0];
			const text2 = textBlock2?.type === "text" ? textBlock2.text : "";
			return new Text(text2, 0, 0);
		},
	});

	pi.registerTool({
		name: "spec_templates",
		label: "Spec Templates",
		description: "List available AI spec-driven development templates.",
		parameters: Type.Object({}),
		promptSnippet: "Show available AI-SDD spec templates",
		async execute() {
			const templates = listTemplates();
			const lines = templates.map(
				(t) => `- ${t.name}: ${t.label} (${t.extensions.join(", ")})`,
			);
			return {
				content: [
					{
						type: "text",
						text: `Available spec templates:\n\n${lines.join("\n")}`,
					},
				],
				details: { templates },
			};
		},
	});
}
