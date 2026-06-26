import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Container, Key, matchesKey, Text } from "@earendil-works/pi-tui";
import { type DiataxisQuadrant, QUADRANT_INFO } from "./diataxis.js";
import {
	formatReviewReport,
	generateReorganizationPlan,
	scanDocs,
} from "./scanner.js";

function resolveDocsDir(cwd: string, docsDir?: string): string {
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

export function registerDocsCommands(pi: ExtensionAPI, getCwd: () => string) {
	pi.registerCommand("docs-review", {
		description: "Review documentation for Diátaxis completeness",
		handler: async (_args, ctx) => {
			const cwd = getCwd();
			const docsDir = resolveDocsDir(cwd);
			const report = scanDocs(docsDir);

			if (!ctx.hasUI) {
				console.log(formatReviewReport(report));
				return;
			}

			await ctx.ui.custom<void>(
				(tui, theme, _kb, done) => {
					const container = new Container();
					const scoreColor =
						report.score >= 80
							? "success"
							: report.score >= 60
								? "warning"
								: "error";

					container.addChild(
						new Text(
							theme.fg("accent", theme.bold("Documentation Review")),
							1,
							1,
						),
					);
					container.addChild(
						new Text(
							theme.fg("muted", "Score: ") +
								theme.fg(scoreColor, `${report.score}/100`) +
								theme.fg(
									"dim",
									` | ${report.totalFiles} files | ${report.totalWords.toLocaleString()} words`,
								),
							2,
							0,
						),
					);
					container.addChild(new Text("", 0, 0));

					// Quadrant counts
					container.addChild(new Text(theme.fg("accent", "Quadrants:"), 2, 0));
					for (const [q, count] of Object.entries(report.quadrantCounts)) {
						if (q === "unknown") {
							container.addChild(
								new Text(theme.fg("dim", `  ❓ unknown: ${count}`), 4, 0),
							);
						} else {
							const info = QUADRANT_INFO[q as DiataxisQuadrant];
							container.addChild(
								new Text(
									theme.fg(info.color, `  ${info.label}: ${count}`),
									4,
									0,
								),
							);
						}
					}
					container.addChild(new Text("", 0, 0));

					// Gaps
					if (report.gaps.length > 0) {
						container.addChild(new Text(theme.fg("accent", "Gaps:"), 2, 0));
						for (const gap of report.gaps) {
							const icon =
								gap.priority === "high"
									? "🔴"
									: gap.priority === "medium"
										? "🟡"
										: "🟢";
							const info = QUADRANT_INFO[gap.quadrant];
							container.addChild(
								new Text(
									theme.fg("text", `  ${icon} ${info.label}: ${gap.message}`),
									4,
									0,
								),
							);
						}
						container.addChild(new Text("", 0, 0));
					}

					// Issues
					const seriousIssues = report.issues.filter(
						(i) => i.severity !== "info",
					);
					if (seriousIssues.length > 0) {
						container.addChild(new Text(theme.fg("accent", "Issues:"), 2, 0));
						for (const issue of seriousIssues.slice(0, 10)) {
							const icon = issue.severity === "error" ? "❌" : "⚠️";
							container.addChild(
								new Text(theme.fg("text", `  ${icon} ${issue.message}`), 4, 0),
							);
						}
						if (seriousIssues.length > 10) {
							container.addChild(
								new Text(
									theme.fg(
										"dim",
										`  ... and ${seriousIssues.length - 10} more`,
									),
									4,
									0,
								),
							);
						}
						container.addChild(new Text("", 0, 0));
					}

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
						width: "90%",
						maxHeight: "90%",
					},
				},
			);
		},
	});

	pi.registerCommand("docs-update", {
		description: "Analyze branch/bookmark changes and suggest doc updates",
		getArgumentCompletions: (_prefix) => null,
		handler: async (args, ctx) => {
			const branch = args.trim();
			if (!branch) {
				ctx.ui.notify("Usage: /docs-update <branch-or-bookmark>", "error");
				return;
			}

			const cwd = getCwd();
			const docsDir = resolveDocsDir(cwd);
			const { execSync } = require("node:child_process");

			let changes = "";
			try {
				changes = execSync(`jj diff --from ${branch} --to @ --stat`, {
					cwd,
					encoding: "utf-8",
					timeout: 10000,
				});
			} catch {
				try {
					changes = execSync(`git diff --stat ${branch}...HEAD`, {
						cwd,
						encoding: "utf-8",
						timeout: 10000,
					});
				} catch {
					ctx.ui.notify(`Could not get changes for ${branch}`, "error");
					return;
				}
			}

			const report = scanDocs(docsDir);

			const lines: string[] = [
				`# Doc Updates for ${branch}`,
				"",
				"## Changed Files",
				"```",
				changes,
				"```",
				"",
				"## Suggested Updates",
			];

			if (/\b(added|A\t)\b/.test(changes)) {
				lines.push("- [ ] Add tutorial step for new features");
				lines.push("- [ ] Create how-to guide for new capabilities");
				lines.push("- [ ] Update reference docs");
			}
			if (/\b(modified|M\t)\b/.test(changes)) {
				lines.push("- [ ] Update affected how-to guides");
				lines.push("- [ ] Update reference docs for changed APIs/options");
			}
			if (/\b(deleted|D\t)\b/.test(changes)) {
				lines.push("- [ ] Remove or deprecate related docs");
				lines.push("- [ ] Add migration notes if breaking");
			}

			lines.push("");
			lines.push("## Current Gaps");
			for (const gap of report.gaps) {
				lines.push(`- ${QUADRANT_INFO[gap.quadrant].label}: ${gap.message}`);
			}

			ctx.ui.setEditorText(lines.join("\n"));
			ctx.ui.notify("Doc update checklist loaded into editor", "info");
		},
	});

	pi.registerCommand("docs-reorganize", {
		description: "Reorganize docs to follow Diátaxis structure",
		handler: async (_args, ctx) => {
			const cwd = getCwd();
			const docsDir = resolveDocsDir(cwd);
			const plan = generateReorganizationPlan(docsDir);
			const fs = require("node:fs");
			const path = require("node:path");

			if (!ctx.hasUI) {
				console.log("Reorganization Plan:");
				console.log(
					`Standard structure: ${plan.hasStandardStructure ? "yes" : "no"}`,
				);
				console.log(`Moves: ${plan.moves.length}`);
				console.log(`New files: ${plan.newFiles.length}`);
				for (const move of plan.moves) {
					console.log(`  ${move.from} -> ${move.to}`);
				}
				return;
			}

			// Show plan with option to apply
			const apply = await ctx.ui.custom<boolean>(
				(_tui, theme, _kb, done) => {
					const container = new Container();
					container.addChild(
						new Text(
							theme.fg("accent", theme.bold("Reorganize Documentation")),
							1,
							1,
						),
					);
					container.addChild(
						new Text(
							theme.fg(
								"muted",
								`Directory: ${docsDir} | Current score: ${plan.report.score}/100`,
							),
							2,
							0,
						),
					);
					container.addChild(new Text("", 0, 0));

					if (plan.moves.length > 0) {
						container.addChild(
							new Text(theme.fg("accent", "Proposed Moves:"), 2, 0),
						);
						for (const move of plan.moves.slice(0, 10)) {
							container.addChild(
								new Text(theme.fg("text", `  ${move.from} → ${move.to}`), 4, 0),
							);
						}
						if (plan.moves.length > 10) {
							container.addChild(
								new Text(
									theme.fg("dim", `  ... and ${plan.moves.length - 10} more`),
									4,
									0,
								),
							);
						}
						container.addChild(new Text("", 0, 0));
					}

					if (plan.newFiles.length > 0) {
						container.addChild(
							new Text(theme.fg("accent", "New Landing Pages:"), 2, 0),
						);
						for (const f of plan.newFiles) {
							container.addChild(
								new Text(
									theme.fg(
										"text",
										`  ${f.path} (${QUADRANT_INFO[f.quadrant].label})`,
									),
									4,
									0,
								),
							);
						}
						container.addChild(new Text("", 0, 0));
					}

					container.addChild(
						new Text(
							theme.fg("warning", "Press Enter to apply, Esc to cancel"),
							1,
							0,
						),
					);

					return {
						render: (w) => container.render(w),
						invalidate: () => container.invalidate(),
						handleInput: (data) => {
							if (matchesKey(data, Key.escape) || matchesKey(data, "ctrl+c")) {
								done(false);
							} else if (
								matchesKey(data, Key.enter) ||
								matchesKey(data, "return")
							) {
								done(true);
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

			if (!apply) {
				ctx.ui.notify("Reorganization cancelled", "info");
				return;
			}

			// Apply changes
			for (const dir of ["tutorials", "how-to", "reference", "explanation"]) {
				const dirPath = path.join(docsDir, dir);
				if (!fs.existsSync(dirPath)) {
					fs.mkdirSync(dirPath, { recursive: true });
				}
			}

			for (const move of plan.moves) {
				const fromPath = path.join(docsDir, move.from);
				const toPath = path.join(docsDir, move.to);
				if (fs.existsSync(fromPath)) {
					fs.mkdirSync(path.dirname(toPath), { recursive: true });
					fs.renameSync(fromPath, toPath);
				}
			}

			for (const f of plan.newFiles) {
				const filePath = path.join(docsDir, f.path);
				if (!fs.existsSync(filePath)) {
					fs.mkdirSync(path.dirname(filePath), { recursive: true });
					fs.writeFileSync(filePath, f.template);
				}
			}

			ctx.ui.notify(
				`Reorganization complete: ${plan.moves.length} moves, ${plan.newFiles.length} new files`,
				"info",
			);
		},
	});
}
