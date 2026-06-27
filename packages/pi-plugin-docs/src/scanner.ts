import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import {
	ANTI_PATTERNS,
	type DiataxisQuadrant,
	QUADRANT_INFO,
} from "./diataxis.js";
import type {
	DocClassification,
	DocFile,
	DocGap,
	DocIssue,
	DocReviewReport,
} from "./types.js";

const DOC_EXTENSIONS = [".md", ".mdx", ".rst", ".txt"];
const SKIP_DIRS = [
	"node_modules",
	".git",
	".jj",
	"__pycache__",
	".venv",
	"venv",
	"dist",
	"build",
	"target",
];
const _MAX_LIST_ITEMS = 7;

function isDocFile(path: string): boolean {
	return DOC_EXTENSIONS.includes(extname(path).toLowerCase());
}

function isLandingPageFile(name: string): boolean {
	const lower = name.toLowerCase();
	return lower === "index.md" || lower === "readme.md" || lower === "index";
}

function walkDir(
	dir: string,
	baseDir: string,
	files: DocFile[] = [],
): DocFile[] {
	for (const entry of readdirSync(dir)) {
		const path = join(dir, entry);
		const rel = relative(baseDir, path);
		if (SKIP_DIRS.includes(entry)) continue;
		const stat = statSync(path);
		if (stat.isDirectory()) {
			walkDir(path, baseDir, files);
		} else if (stat.isFile() && isDocFile(path)) {
			const content = readFileSync(path, "utf-8");
			files.push({
				path,
				relativePath: rel,
				name: basename(rel),
				content,
				wordCount: content.split(/\s+/).length,
				headingCount: (content.match(/^#{1,6}\s+/gm) || []).length,
				codeBlockCount: (content.match(/^```/gm) || []).length / 2,
			});
		}
	}
	return files;
}

function detectQuadrantFromPath(relPath: string): DiataxisQuadrant | undefined {
	const lower = relPath.toLowerCase();
	if (lower.includes("tutorial")) return "tutorial";
	if (
		lower.includes("how-to") ||
		lower.includes("howto") ||
		lower.includes("how_to")
	)
		return "howto";
	if (
		lower.includes("reference") ||
		lower.includes("api") ||
		lower.includes("ref")
	)
		return "reference";
	if (
		lower.includes("explanation") ||
		lower.includes("explain") ||
		lower.includes("concept")
	)
		return "explanation";
	return undefined;
}

/**
 * Deep content classification using Diátaxis principles.
 */
function classifyByContent(content: string): {
	quadrant: DiataxisQuadrant | "unknown";
	confidence: number;
	reason: string;
} {
	const _lower = content.toLowerCase();
	const lines = content.split("\n");
	const firstHeading = lines.find((l) => l.match(/^#+\s+/)) || "";

	// Explicit labels (highest confidence)
	if (
		/^#+\s*(tutorial|getting started|quick start|lesson|beginner)/im.test(
			firstHeading,
		)
	) {
		return {
			quadrant: "tutorial",
			confidence: 0.95,
			reason: "Explicitly labeled as tutorial in heading",
		};
	}
	if (/^#+\s*(how to|how-to|recipe|guide:|troubleshoot)/im.test(firstHeading)) {
		return {
			quadrant: "howto",
			confidence: 0.95,
			reason: "Explicitly labeled as how-to in heading",
		};
	}
	if (
		/^#+\s*(reference|api|function|class|method|type|enum|command|option|flag)/im.test(
			firstHeading,
		)
	) {
		return {
			quadrant: "reference",
			confidence: 0.95,
			reason: "Explicitly labeled as reference/API in heading",
		};
	}
	if (
		/^#+\s*(explanation|understanding|why|concept|background|about)/im.test(
			firstHeading,
		)
	) {
		return {
			quadrant: "explanation",
			confidence: 0.95,
			reason: "Explicitly labeled as explanation in heading",
		};
	}

	// Content heuristics based on Diátaxis principles
	const hasSteps =
		/(step \d+|\d+\.|first,.*then|next,|finally,|^\d+\.\s+\w+)/im.test(content);
	const hasCodeBlocks = (content.match(/^```/gm) || []).length > 2;
	const hasTables = (content.match(/\|.*\|.*\|/g) || []).length > 2;
	const hasDefinitions =
		/(is defined as|refers to|means|consists of|returns|parameters|type:)/i.test(
			content,
		);
	const hasWhy =
		/(why|because|reason|rationale|this is why|the reason|historically)/i.test(
			content,
		);
	const hasProblem =
		/(problem|issue|error|troubleshoot|fix|solve|how do I|how to)/i.test(
			content,
		);
	const hasOpinion =
		/(better than|worse than|preferable|recommended|not recommended|should|should not)/i.test(
			content,
		);
	const hasAnalogy = /(analogous to|similar to|like a|is like)/i.test(content);
	const hasWeWill = /(we will|let's|we're going to|in this tutorial)/i.test(
		content,
	);
	const hasIfYouWant = /(if you want|to achieve|if you need|in order to)/i.test(
		content,
	);
	const isShort = content.split(/\s+/).length < 300;
	const hasLists = (content.match(/^\s*[-*]\s+/gm) || []).length > 3;
	const _hasImperatives =
		/^(Do|Run|Set|Configure|Install|Create|Add|Remove|Delete|Update)/im.test(
			content,
		);

	// Tutorial signals: learning-oriented, concrete steps, "we" language
	if (hasWeWill && hasSteps && hasCodeBlocks) {
		return {
			quadrant: "tutorial",
			confidence: 0.85,
			reason: "Learning-oriented with concrete steps and 'we' language",
		};
	}

	// How-to signals: problem-oriented, conditional imperatives
	if (hasProblem && (hasSteps || hasIfYouWant) && !hasWeWill) {
		return {
			quadrant: "howto",
			confidence: 0.8,
			reason: "Problem-oriented with conditional guidance",
		};
	}

	// Reference signals: tables, definitions, lists, neutral
	if ((hasTables || hasDefinitions) && !hasWhy && !hasOpinion && !hasProblem) {
		return {
			quadrant: "reference",
			confidence: 0.8,
			reason: "Structured information with definitions or tables",
		};
	}

	if (hasLists && isShort && !hasWhy && !hasSteps) {
		return {
			quadrant: "reference",
			confidence: 0.7,
			reason: "List-based, short, factual",
		};
	}

	// Explanation signals: why, opinion, analogy, connections
	if (hasWhy && (hasOpinion || hasAnalogy)) {
		return {
			quadrant: "explanation",
			confidence: 0.8,
			reason: "Discusses reasons with perspective or analogy",
		};
	}

	if (hasOpinion && !hasSteps && !hasProblem) {
		return {
			quadrant: "explanation",
			confidence: 0.7,
			reason: "Contains judgement/opinion without action steps",
		};
	}

	// Weak signals
	if (hasSteps && hasCodeBlocks) {
		return {
			quadrant: "tutorial",
			confidence: 0.6,
			reason: "Step-by-step with code (could be tutorial or how-to)",
		};
	}

	if (hasProblem) {
		return {
			quadrant: "howto",
			confidence: 0.55,
			reason: "Problem-oriented but weak other signals",
		};
	}

	return {
		quadrant: "unknown",
		confidence: 0.3,
		reason: "Could not determine quadrant from content",
	};
}

/**
 * Check for Diátaxis-specific issues in a document.
 */
function checkIssues(
	file: DocFile,
	quadrant: DiataxisQuadrant | "unknown",
	detectedByPath: boolean,
	isLandingPage: boolean,
): DocIssue[] {
	const issues: DocIssue[] = [];
	const content = file.content;
	const _lower = content.toLowerCase();
	const hasTables = (content.match(/\|.*\|.*\|/g) || []).length > 2;
	const hasDefinitions =
		/(is defined as|refers to|means|consists of|returns|parameters|type:)/i.test(
			content,
		);
	const hasImperatives =
		/^(Do|Run|Set|Configure|Install|Create|Add|Remove|Delete|Update)/im.test(
			content,
		);
	const hasOpinion =
		/(better than|worse than|preferable|recommended|not recommended|should|should not)/i.test(
			content,
		);
	const hasWhy =
		/(why|because|reason|rationale|this is why|the reason|historically)/i.test(
			content,
		);
	const hasAnalogy = /(analogous to|similar to|like a|is like)/i.test(content);

	// Universal issues
	if (!isLandingPage && file.wordCount < 100) {
		issues.push({
			severity: "warning",
			message: `Very short (${file.wordCount} words) - may not adequately cover its topic`,
			category: "completeness",
		});
	}

	if (!content.includes("#")) {
		issues.push({
			severity: "error",
			message: "No headings found - hard to navigate",
			category: "structure",
		});
	}

	// Agent-focused quality: avoid vague language
	if (
		!isLandingPage &&
		/(\betc\.?\b|\bvarious\b|\bseveral\b|\bsome\b|\bmany\b|\bthings?\b|\bstuff\b)/i.test(
			content,
		)
	) {
		issues.push({
			severity: "info",
			message:
				"Avoid vague language (etc., various, some, things) so agents can act precisely",
			category: "content",
		});
	}

	if (quadrant === "unknown" && !detectedByPath) {
		issues.push({
			severity: "warning",
			message: "Cannot determine Diátaxis quadrant - content is ambiguous",
			category: "content",
		});
	}

	if (quadrant === "unknown") return issues;

	// Landing pages are navigation aids, not full quadrant documents
	if (isLandingPage) {
		if (file.wordCount < 30) {
			issues.push({
				severity: "warning",
				message: `Landing page is very short (${file.wordCount} words) - should introduce the section and list documents`,
				category: "completeness",
			});
		}
		if (!content.match(/^#+\s*(in this section|documents|contents)/im)) {
			issues.push({
				severity: "warning",
				message:
					"Landing page should have a section listing the documents in this quadrant",
				category: "structure",
			});
		}
		if ((content.match(/^\s*[-*]\s+\[.*\]\(.*\)/gm) || []).length < 2) {
			issues.push({
				severity: "info",
				message: "Landing page should link to at least two documents",
				category: "structure",
			});
		}
		if (!/related sections|see also|for agents/im.test(content)) {
			issues.push({
				severity: "info",
				message:
					"Landing page should include cross-references to other sections or agent guidance",
				category: "content",
			});
		}
		return issues;
	}

	const _info = QUADRANT_INFO[quadrant];

	// Tutorial-specific checks
	if (quadrant === "tutorial") {
		if (file.codeBlockCount === 0) {
			issues.push({
				severity: "error",
				message:
					"Tutorial should include code/practical examples (learner learns by doing)",
				category: "content",
			});
		}

		const _hasExplanation = /\n\n[A-Za-z].{50,}\n\n[A-Za-z].{50,}/.test(
			content,
		);
		const explanationRatio =
			(content.match(/\n\n[A-Za-z]/g) || []).length / file.wordCount;
		if (explanationRatio > 0.1 && file.wordCount > 500) {
			issues.push({
				severity: "warning",
				message:
					"Large blocks of text detected - may be explanation creeping into tutorial. Link to explanation docs instead.",
				category: "content",
			});
		}

		if (
			!/(notice that|remember that|let's check|you will see|the output should)/i.test(
				content,
			)
		) {
			issues.push({
				severity: "info",
				message:
					"Consider adding observational cues ('Notice that…', 'You will see…') to guide the learner",
				category: "style",
			});
		}

		if (
			/(alternatively|you can also|another way|option:|options:)/i.test(content)
		) {
			issues.push({
				severity: "warning",
				message:
					"Tutorial presents alternatives - Diátaxis says ignore options and alternatives in tutorials",
				category: "content",
			});
		}
	}

	// How-to specific checks
	if (quadrant === "howto") {
		if (!/(how to|guide|recipe)/i.test(file.name) && !detectedByPath) {
			issues.push({
				severity: "info",
				message: `Filename "${file.name}" does not clearly indicate it's a how-to guide`,
				category: "structure",
			});
		}

		if (!file.content.match(/^#+\s*(how to|how-to)/im)) {
			issues.push({
				severity: "info",
				message:
					"Title should clearly state what problem the guide solves (e.g., 'How to…')",
				category: "style",
			});
		}

		if (/(learn|understand|we will learn|this will teach)/i.test(content)) {
			issues.push({
				severity: "warning",
				message:
					"How-to guide uses teaching language - may be conflated with tutorial",
				category: "content",
			});
		}

		// Agent-focused: how-to guides should have concrete numbered steps
		if (!/^\d+\./m.test(content) && !/^\s*[-*]\s+/m.test(content)) {
			issues.push({
				severity: "warning",
				message:
					"How-to guide lacks numbered or bulleted steps - agents need clear action sequences",
				category: "structure",
			});
		}

		// Check for reference creep
		if (file.wordCount > 2000 && file.codeBlockCount > 5) {
			const optionCoverage = (
				content.match(/\b(option|flag|parameter|config|setting)\b/gi) || []
			).length;
			if (optionCoverage > 10) {
				issues.push({
					severity: "info",
					message:
						"Extensive option coverage - consider linking to reference docs instead of including all options",
					category: "style",
				});
			}
		}
	}

	// Reference-specific checks
	if (quadrant === "reference") {
		if (
			/(why|because|the reason|historically|we recommend|you should)/i.test(
				content,
			) &&
			!/(why|because).{0,30}\(see explanation\)/i.test(content)
		) {
			issues.push({
				severity: "warning",
				message:
					"Reference contains explanatory/opinionated language - move to explanation docs",
				category: "content",
			});
		}

		if (!hasTables && !hasDefinitions && file.wordCount > 300) {
			issues.push({
				severity: "info",
				message:
					"Consider structuring with tables or definition lists for easier consultation",
				category: "style",
			});
		}

		// Agent-focused: reference should include concrete examples
		if (file.codeBlockCount === 0 && !content.includes("Example")) {
			issues.push({
				severity: "info",
				message:
					"Reference benefits from code examples or concrete values that agents can copy",
				category: "content",
			});
		}
	}

	// Explanation-specific checks
	if (quadrant === "explanation") {
		if (hasImperatives && !/(for example|consider|imagine)/i.test(content)) {
			issues.push({
				severity: "warning",
				message:
					"Explanation contains imperatives ('Do this…') - may be creeping into tutorial/how-to territory",
				category: "content",
			});
		}

		if (!hasOpinion && !hasWhy && !hasAnalogy) {
			issues.push({
				severity: "info",
				message:
					"Explanation lacks perspective or connections - consider adding context or comparisons",
				category: "style",
			});
		}
	}

	// Anti-pattern detection
	for (const ap of ANTI_PATTERNS) {
		if (!ap.quadrants.includes(quadrant)) continue;
		const detected = detectAntiPattern(content, ap.name);
		if (detected) {
			issues.push({
				severity: "error",
				message: `Anti-pattern: ${ap.name} - ${ap.description}. Fix: ${ap.fix}`,
				category: "content",
			});
		}
	}

	return issues;
}

function detectAntiPattern(content: string, name: string): boolean {
	const _lower = content.toLowerCase();
	switch (name) {
		case "Tutorial-Howto Conflation":
			return (
				/(we will learn|let's learn|in this tutorial).{0,100}(how to|if you want to)/is.test(
					content,
				) || /(how to).{0,100}(we will|let's|tutorial)/is.test(content)
			);
		case "Tutorial Overload":
			return (
				(content.match(/\n\n[A-Za-z]/g) || []).length > 10 &&
				(content.match(/^```/gm) || []).length < 4
			);
		case "Reference Creep":
			return /(this is useful because|the reason for this|why we do this)/i.test(
				content,
			);
		case "How-to Guide Completeness":
			return (
				(content.match(/\b(option|flag|parameter|argument)\b/gi) || []).length >
				15
			);
		default:
			return false;
	}
}

function identifyGaps(
	classifications: DocClassification[],
	docsDir: string,
): DocGap[] {
	const gaps: DocGap[] = [];
	const hasQuadrant = (q: DiataxisQuadrant) =>
		classifications.some((c) => c.quadrant === q);

	if (!hasQuadrant("tutorial")) {
		gaps.push({
			quadrant: "tutorial",
			message:
				"No tutorials found. Users need a learning-oriented experience to get started. Add a 'Getting Started' or 'Quick Start' tutorial.",
			priority: "high",
		});
	}
	if (!hasQuadrant("howto")) {
		gaps.push({
			quadrant: "howto",
			message:
				"No how-to guides found. Users need goal-oriented directions for real-world problems. Add practical recipes like 'How to deploy' or 'How to configure'.",
			priority: "high",
		});
	}
	if (!hasQuadrant("reference")) {
		gaps.push({
			quadrant: "reference",
			message:
				"No reference docs found. Users need technical descriptions of the machinery. Add API docs, command references, or configuration options.",
			priority: "medium",
		});
	}
	if (!hasQuadrant("explanation")) {
		gaps.push({
			quadrant: "explanation",
			message:
				"No explanation docs found. Users need understanding-oriented discussion. Add 'About X' or 'Why we chose Y' articles.",
			priority: "medium",
		});
	}

	// Check for landing pages
	const quadrants = ["tutorial", "howto", "reference", "explanation"] as const;
	for (const q of quadrants) {
		const hasLanding = classifications.some((c) => {
			return c.quadrant === q && c.isLandingPage;
		});
		if (!hasLanding && hasQuadrant(q)) {
			gaps.push({
				quadrant: q,
				message: `${QUADRANT_INFO[q].label} section lacks a landing page (index.md or README.md). Landing pages provide overview and guide users into the section.`,
				priority: "low",
			});
		}
	}

	return gaps;
}

function calculateScore(
	classifications: DocClassification[],
	gaps: DocGap[],
	issues: DocIssue[],
): number {
	let score = 100;
	score -= gaps.filter((g) => g.priority === "high").length * 15;
	score -= gaps.filter((g) => g.priority === "medium").length * 10;
	score -= gaps.filter((g) => g.priority === "low").length * 3;
	score -= issues.filter((i) => i.severity === "error").length * 10;
	score -= issues.filter((i) => i.severity === "warning").length * 5;
	score -= issues.filter((i) => i.severity === "info").length * 1;
	const unknowns = classifications.filter(
		(c) => c.quadrant === "unknown",
	).length;
	score -= unknowns * 5;
	return Math.max(0, Math.min(100, score));
}

export function scanDocs(docsDir: string): DocReviewReport {
	const files = walkDir(docsDir, docsDir);
	const classifications: DocClassification[] = [];

	for (const file of files) {
		const fromPath = detectQuadrantFromPath(file.relativePath);
		const fromContent = classifyByContent(file.content);

		let quadrant: DiataxisQuadrant | "unknown";
		let confidence: number;
		let reason: string;

		if (fromPath) {
			quadrant = fromPath;
			confidence = 0.95;
			reason = `Located in ${fromPath} directory`;
		} else {
			quadrant = fromContent.quadrant;
			confidence = fromContent.confidence;
			reason = fromContent.reason;
		}

		const isLandingPage = isLandingPageFile(file.name);
		const issues = checkIssues(file, quadrant, !!fromPath, isLandingPage);

		classifications.push({
			file,
			quadrant,
			isLandingPage,
			confidence,
			reason,
			issues,
		});
	}

	const quadrantCounts: Record<DiataxisQuadrant | "unknown", number> = {
		tutorial: 0,
		howto: 0,
		reference: 0,
		explanation: 0,
		unknown: 0,
	};

	for (const c of classifications) {
		quadrantCounts[c.quadrant]++;
	}

	const gaps = identifyGaps(classifications, docsDir);
	const allIssues = classifications.flatMap((c) => c.issues);
	const score = calculateScore(classifications, gaps, allIssues);

	return {
		docsDir,
		totalFiles: files.length,
		totalWords: files.reduce((sum, f) => sum + f.wordCount, 0),
		classifications,
		quadrantCounts,
		gaps,
		issues: allIssues,
		score,
	};
}

export function formatReviewReport(report: DocReviewReport): string {
	const lines: string[] = [];
	lines.push(`# Documentation Review (Diátaxis Framework)`);
	lines.push("");
	lines.push(`**Score:** ${report.score}/100`);
	lines.push(
		`**Files:** ${report.totalFiles} (${report.totalWords.toLocaleString()} words)`,
	);
	lines.push("");

	lines.push(`## Quadrant Coverage`);
	for (const [q, count] of Object.entries(report.quadrantCounts)) {
		if (q === "unknown") {
			lines.push(`- ❓ unknown: ${count}`);
		} else {
			const info = QUADRANT_INFO[q as DiataxisQuadrant];
			lines.push(`- ${info.label}: ${count}`);
		}
	}
	lines.push("");

	if (report.gaps.length > 0) {
		lines.push(`## Gaps`);
		for (const gap of report.gaps) {
			const icon =
				gap.priority === "high"
					? "🔴"
					: gap.priority === "medium"
						? "🟡"
						: "🟢";
			const info = QUADRANT_INFO[gap.quadrant];
			lines.push(`- ${icon} **${info.label}**: ${gap.message}`);
		}
		lines.push("");
	}

	if (report.issues.filter((i) => i.severity !== "info").length > 0) {
		lines.push(`## Issues`);
		for (const issue of report.issues.filter((i) => i.severity !== "info")) {
			const icon = issue.severity === "error" ? "❌" : "⚠️";
			lines.push(`- ${icon} ${issue.message} (${issue.category})`);
		}
		lines.push("");
	}

	lines.push(`## Files`);
	for (const c of report.classifications) {
		const info = c.quadrant !== "unknown" ? QUADRANT_INFO[c.quadrant] : null;
		const label = info ? info.label : "unknown";
		const landingTag = c.isLandingPage ? " [landing page]" : "";
		lines.push(
			`- **${c.file.relativePath}** → ${label}${landingTag} (${Math.round(c.confidence * 100)}%)`,
		);
		lines.push(`  ${c.reason}`);
		if (c.issues.length > 0) {
			for (const issue of c.issues) {
				const icon =
					issue.severity === "error"
						? "❌"
						: issue.severity === "warning"
							? "⚠️"
							: "ℹ️";
				lines.push(`  ${icon} ${issue.message}`);
			}
		}
	}

	return lines.join("\n");
}

export function generateReorganizationPlan(docsDir: string) {
	const report = scanDocs(docsDir);
	const { readdirSync } = require("node:fs");

	// Check current structure
	const entries = readdirSync(docsDir);
	const hasStandardStructure = [
		"tutorials",
		"how-to",
		"reference",
		"explanation",
	].every((dir) => entries.some((e: string) => e.toLowerCase() === dir));

	const moves: { from: string; to: string; reason: string }[] = [];
	const newFiles: {
		path: string;
		quadrant: DiataxisQuadrant;
		template: string;
	}[] = [];

	// Suggest moves for classified files (skip landing pages)
	for (const c of report.classifications) {
		if (c.quadrant === "unknown" || c.isLandingPage) continue;
		const targetDir = c.quadrant === "howto" ? "how-to" : `${c.quadrant}s`;
		const currentDir = c.file.relativePath.split("/")[0]?.toLowerCase() || "";
		if (
			!["tutorials", "how-to", "reference", "explanation"].includes(currentDir)
		) {
			moves.push({
				from: c.file.relativePath,
				to: `${targetDir}/${c.file.name}`,
				reason: `Classified as ${QUADRANT_INFO[c.quadrant].label.toLowerCase()}`,
			});
		}
	}

	// Suggest new files for gaps
	for (const gap of report.gaps) {
		if (gap.priority === "high") {
			const dir = gap.quadrant === "howto" ? "how-to" : `${gap.quadrant}s`;
			newFiles.push({
				path: `${dir}/README.md`,
				quadrant: gap.quadrant,
				template: generateLandingTemplate(gap.quadrant),
			});
		}
	}

	return {
		hasStandardStructure,
		moves,
		newFiles,
		report,
	};
}

function generateLandingTemplate(quadrant: DiataxisQuadrant): string {
	const info = QUADRANT_INFO[quadrant];
	const dir = quadrant === "howto" ? "how-to" : `${quadrant}s`;
	const related = [
		quadrant === "tutorial" ? "how-to" : "tutorials",
		quadrant === "reference" ? "explanation" : "reference",
	].filter((r) => r !== dir);

	return `# ${info.label}

${info.description}. They are ${info.orientedTo.toLowerCase()}.

## Purpose

${info.purpose}. Use the documents in this section when you ${info.answers.toLowerCase().replace(/\?$/, "")}.

## Documents in this section

Add your ${info.label.toLowerCase()} here and list them below:

- [Title of first document](first-document.md) — one-sentence description.
- [Title of second document](second-document.md) — one-sentence description.

## When to use this section

- ${info.answers}
- You are ${info.orientedTo.toLowerCase()}.

## Related sections

- [${capitalize(related[0] ?? "tutorials")}](../${related[0] ?? "tutorials"}/index.md)
- [${capitalize(related[1] ?? "reference")}](../${related[1] ?? "reference"}/index.md)
- [Explanation](../explanation/index.md)

## For agents

When updating this plugin or project, keep this landing page in sync with the documents in this directory. If you add, remove, or rename a document, update the list above and verify the cross-links still work.

---

*Analogy: ${info.analogy}.*
`;
}

function capitalize(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

export { generateLandingTemplate };
