import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Text } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import {
	type DiataxisQuadrant,
	getQualityChecklist,
	QUADRANT_INFO,
} from "./diataxis.js";
import {
	formatReviewReport,
	generateReorganizationPlan,
	scanDocs,
} from "./scanner.js";
import type { DocReviewReport } from "./types.js";

const DOCS_REVIEW_PARAMS = Type.Object({
	docsDir: Type.Optional(
		Type.String({
			description: "Path to docs directory (defaults to docs/ or ./)",
		}),
	),
	format: Type.Optional(
		Type.String({
			description: "Output format: markdown or json",
			default: "markdown",
		}),
	),
});

const DOCS_UPDATE_PARAMS = Type.Object({
	branch: Type.String({ description: "Branch/bookmark/PR to compare against" }),
	docsDir: Type.Optional(
		Type.String({ description: "Path to docs directory" }),
	),
});

const DOCS_REORGANIZE_PARAMS = Type.Object({
	docsDir: Type.Optional(
		Type.String({ description: "Path to docs directory" }),
	),
	dryRun: Type.Optional(
		Type.Boolean({
			description: "Show plan without making changes",
			default: true,
		}),
	),
});

export function resolveDocsDir(cwd: string, docsDir?: string): string {
	if (docsDir) return docsDir;
	const { statSync } = require("node:fs");
	const candidates = ["docs", "doc", "Documentation", "documentation"];
	for (const c of candidates) {
		try {
			const s = statSync(`${cwd}/${c}`);
			if (s.isDirectory()) return `${cwd}/${c}`;
		} catch {}
	}
	return cwd;
}

function getVcsChanges(cwd: string, branch: string): string {
	const { execSync } = require("node:child_process");
	try {
		return execSync(`jj diff --from ${branch} --to @ --stat`, {
			cwd,
			encoding: "utf-8",
			timeout: 10000,
		});
	} catch {}
	try {
		return execSync(`git diff --stat ${branch}...HEAD`, {
			cwd,
			encoding: "utf-8",
			timeout: 10000,
		});
	} catch {}
	return "Could not detect changes. Ensure branch/bookmark exists.";
}

export function registerDocsTools(pi: ExtensionAPI, getCwd: () => string) {
	pi.registerTool({
		name: "docs_review",
		label: "Docs Review",
		description:
			"Review documentation for Diátaxis completeness. Analyzes docs directory, classifies files into the four quadrants (tutorials, how-to guides, reference, explanation), detects anti-patterns, identifies gaps, and scores overall quality.",
		parameters: DOCS_REVIEW_PARAMS,
		promptSnippet: "Review documentation following the Diátaxis framework",
		promptGuidelines: [
			"Use docs_review to assess documentation quality against the Diátaxis framework.",
			"A score below 60 indicates significant gaps in one or more quadrants.",
			"Pay attention to anti-patterns like tutorial-howto conflation or reference creep.",
			"The tool checks for: quadrant coverage, anti-patterns, writing style per quadrant, and structural issues.",
		],

		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			const cwd = getCwd();
			const docsDir = resolveDocsDir(cwd, params.docsDir);
			const report = scanDocs(docsDir);

			if (params.format === "json") {
				return {
					content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
					details: { report },
				};
			}

			return {
				content: [{ type: "text", text: formatReviewReport(report) }],
				details: { report },
			};
		},

		renderResult(result, { expanded }, theme, _context) {
			const details = result.details as
				| { report?: DocReviewReport }
				| undefined;
			if (!details?.report) return new Text(theme.fg("dim", "No report"), 0, 0);

			const report = details.report;
			const score = report.score;
			const scoreColor =
				score >= 80 ? "success" : score >= 60 ? "warning" : "error";

			if (!expanded) {
				return new Text(
					theme.fg("muted", `Docs: `) +
						theme.fg(scoreColor, `${score}/100`) +
						theme.fg(
							"dim",
							` | ${report.totalFiles} files | ${report.gaps.length} gaps | ${report.issues.filter((i) => i.severity !== "info").length} issues`,
						),
					0,
					0,
				);
			}

			const summary = [
				`Score: ${score}/100`,
				`Files: ${report.totalFiles}`,
				`Gaps: ${report.gaps.length}`,
				`Issues: ${report.issues.length}`,
				"",
				"Quadrants:",
				`  Tutorials: ${report.quadrantCounts.tutorial}`,
				`  How-to: ${report.quadrantCounts.howto}`,
				`  Reference: ${report.quadrantCounts.reference}`,
				`  Explanation: ${report.quadrantCounts.explanation}`,
			].join("\n");

			return new Text(summary, 0, 0);
		},
	});

	pi.registerTool({
		name: "docs_update",
		label: "Docs Update",
		description:
			"Analyze code changes in a branch/bookmark/PR and suggest documentation updates. Identifies which Diátaxis quadrants need updates based on changed files.",
		parameters: DOCS_UPDATE_PARAMS,
		promptSnippet: "Suggest documentation updates for branch changes",
		promptGuidelines: [
			"Use docs_update when reviewing a PR or branch that may need doc updates.",
			"The tool shows changed files and maps them to Diátaxis quadrants that need attention.",
			"New features typically need: tutorial updates, new how-to guides, and reference updates.",
			"Bug fixes may need: how-to guide updates (if workaround exists) and reference updates.",
			"Architectural changes need: explanation docs and possibly new tutorials.",
		],

		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			const cwd = getCwd();
			const changes = getVcsChanges(cwd, params.branch);
			const docsDir = resolveDocsDir(cwd, params.docsDir);
			const report = scanDocs(docsDir);

			const lines: string[] = [];
			lines.push(`# Documentation Update Analysis`);
			lines.push("");
			lines.push(`**Branch:** ${params.branch}`);
			lines.push(`**Docs Directory:** ${docsDir}`);
			lines.push(`**Current Docs Score:** ${report.score}/100`);
			lines.push("");

			lines.push(`## Changed Files`);
			lines.push("```");
			lines.push(changes);
			lines.push("```");
			lines.push("");

			// Analyze what needs updating
			lines.push(`## Recommended Documentation Updates`);
			lines.push("");

			if (changes.includes(".md") || changes.includes(".rst")) {
				lines.push("- [ ] Review changed documentation files for consistency");
			}

			const hasNewFiles = changes.includes("A\t") || changes.includes("added");
			const hasAPIChanges =
				/(api|endpoint|route|controller|handler|method|function)/i.test(
					changes,
				);
			const hasConfigChanges = /(config|setting|option|flag|env)/i.test(
				changes,
			);
			const _hasUIChanges = /(ui|component|page|view|template)/i.test(changes);
			const hasBreakingChanges = /(breaking|deprecat|remov|delet)/i.test(
				changes,
			);

			if (hasNewFiles) {
				lines.push("### 🆕 New Features Detected");
				lines.push(
					"- [ ] **Tutorial**: Add a step to the getting-started guide or create a new tutorial",
				);
				lines.push("- [ ] **How-to Guide**: Create 'How to use [new feature]'");
				lines.push(
					"- [ ] **Reference**: Document API/options for the new feature",
				);
				lines.push("");
			}

			if (hasAPIChanges) {
				lines.push("### 🔌 API Changes Detected");
				lines.push("- [ ] **Reference**: Update API reference docs");
				lines.push(
					"- [ ] **How-to Guide**: Update any guides that use changed endpoints/methods",
				);
				lines.push("");
			}

			if (hasConfigChanges) {
				lines.push("### ⚙️ Configuration Changes Detected");
				lines.push("- [ ] **Reference**: Update configuration reference");
				lines.push("- [ ] **How-to Guide**: Update 'How to configure' guides");
				lines.push("");
			}

			if (hasBreakingChanges) {
				lines.push("### ⚠️ Breaking Changes Detected");
				lines.push("- [ ] **How-to Guide**: Add migration guide");
				lines.push(
					"- [ ] **Explanation**: Document rationale for breaking changes",
				);
				lines.push("- [ ] **Tutorial**: Update getting-started if affected");
				lines.push("");
			}

			if (report.gaps.length > 0) {
				lines.push(`## Existing Documentation Gaps`);
				for (const gap of report.gaps) {
					const info = QUADRANT_INFO[gap.quadrant];
					lines.push(`- **${info.label}**: ${gap.message}`);
				}
				lines.push("");
			}

			lines.push(`## Diátaxis Quadrant Checklist`);
			for (const q of [
				"tutorial",
				"howto",
				"reference",
				"explanation",
			] as DiataxisQuadrant[]) {
				const info = QUADRANT_INFO[q];
				lines.push(`### ${info.label}`);
				for (const check of getQualityChecklist(q).slice(0, 4)) {
					lines.push(`- ${check}`);
				}
				lines.push("");
			}

			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: { changes, report },
			};
		},
	});

	pi.registerTool({
		name: "docs_reorganize",
		label: "Docs Reorganize",
		description:
			"Generate and optionally apply a Diátaxis-compliant documentation structure. Creates standard directories (tutorials/, how-to/, reference/, explanation/) and suggests file moves. Run with dryRun=true first.",
		parameters: DOCS_REORGANIZE_PARAMS,
		promptSnippet: "Reorganize docs to follow Diátaxis structure",
		promptGuidelines: [
			"Use docs_reorganize when docs lack clear Diátaxis structure.",
			"Always run with dryRun=true first to review the plan.",
			"The tool creates directories and suggests moves, but does not move files unless dryRun=false.",
			"Follows the organic approach: create structure as content demands it, not empty scaffolding.",
		],

		async execute(_toolCallId, params, _signal, _onUpdate, _ctx) {
			const cwd = getCwd();
			const docsDir = resolveDocsDir(cwd, params.docsDir);
			const plan = generateReorganizationPlan(docsDir);
			const fs = require("node:fs");
			const path = require("node:path");

			const lines: string[] = [];
			lines.push(`# Documentation Reorganization Plan`);
			lines.push("");
			lines.push(
				`Mode: ${params.dryRun !== false ? "**DRY RUN** (no changes)" : "**APPLYING CHANGES**"}`,
			);
			lines.push("");

			if (plan.hasStandardStructure) {
				lines.push(`✅ Standard Diátaxis structure already exists.`);
			} else {
				lines.push(`❌ Standard Diátaxis structure not found.`);
			}
			lines.push("");

			lines.push(`## Current State`);
			lines.push(`- Files: ${plan.report.totalFiles}`);
			lines.push(`- Score: ${plan.report.score}/100`);
			lines.push(`- Gaps: ${plan.report.gaps.length}`);
			lines.push("");

			if (plan.moves.length > 0) {
				lines.push(`## Proposed Moves`);
				for (const move of plan.moves) {
					lines.push(`- \`${move.from}\` → \`${move.to}\``);
					lines.push(`  ${move.reason}`);
				}
				lines.push("");
			}

			if (plan.newFiles.length > 0) {
				lines.push(`## New Landing Pages`);
				for (const f of plan.newFiles) {
					lines.push(`- \`${f.path}\` (${QUADRANT_INFO[f.quadrant].label})`);
				}
				lines.push("");
			}

			if (params.dryRun === false) {
				// Create directories
				for (const dir of ["tutorials", "how-to", "reference", "explanation"]) {
					const dirPath = path.join(docsDir, dir);
					if (!fs.existsSync(dirPath)) {
						fs.mkdirSync(dirPath, { recursive: true });
						lines.push(`✅ Created directory: ${dir}/`);
					}
				}

				// Move files
				for (const move of plan.moves) {
					const fromPath = path.join(docsDir, move.from);
					const toPath = path.join(docsDir, move.to);
					if (fs.existsSync(fromPath)) {
						fs.mkdirSync(path.dirname(toPath), { recursive: true });
						fs.renameSync(fromPath, toPath);
						lines.push(`✅ Moved: ${move.from} → ${move.to}`);
					}
				}

				// Create landing pages
				for (const f of plan.newFiles) {
					const filePath = path.join(docsDir, f.path);
					if (!fs.existsSync(filePath)) {
						fs.mkdirSync(path.dirname(filePath), { recursive: true });
						fs.writeFileSync(filePath, f.template);
						lines.push(`✅ Created: ${f.path}`);
					}
				}

				lines.push("");
				lines.push("**Reorganization complete.**");
			} else {
				lines.push("Run with `dryRun: false` to apply these changes.");
			}

			return {
				content: [{ type: "text", text: lines.join("\n") }],
				details: { plan, applied: params.dryRun === false },
			};
		},
	});
}
