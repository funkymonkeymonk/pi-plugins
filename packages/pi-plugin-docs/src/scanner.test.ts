import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	formatReviewReport,
	generateLandingTemplate,
	generateReorganizationPlan,
	scanDocs,
} from "./scanner.js";
import type { DocReviewReport } from "./types.js";

function createTempDir(): string {
	return mkdtempSync(join(tmpdir(), "pi-docs-test-"));
}

describe("scanner", () => {
	let tempDir: string;

	beforeEach(() => {
		tempDir = createTempDir();
	});

	afterEach(() => {
		rmSync(tempDir, { recursive: true, force: true });
	});

	describe("scanDocs", () => {
		it("returns empty report for empty directory", () => {
			const report = scanDocs(tempDir);
			expect(report.docsDir).toBe(tempDir);
			expect(report.totalFiles).toBe(0);
			expect(report.classifications).toEqual([]);
			// Empty dir means all quadrants missing, so score is penalized
			expect(report.score).toBeLessThan(100);
			expect(report.gaps.length).toBeGreaterThan(0);
		});

		it("classifies tutorial by path", () => {
			const tutorialsDir = join(tempDir, "tutorials");
			mkdirSync(tutorialsDir);
			writeFileSync(
				join(tutorialsDir, "intro.md"),
				"# Introduction\n\nWelcome!\n",
			);
			const report = scanDocs(tempDir);
			expect(report.totalFiles).toBe(1);
			expect(report.classifications[0].quadrant).toBe("tutorial");
			expect(report.classifications[0].confidence).toBe(0.95);
			expect(report.quadrantCounts.tutorial).toBe(1);
		});

		it("classifies how-to by path", () => {
			const howtoDir = join(tempDir, "how-to");
			mkdirSync(howtoDir);
			writeFileSync(
				join(howtoDir, "deploy.md"),
				"# Deploy\n\nSteps to deploy.\n",
			);
			const report = scanDocs(tempDir);
			expect(report.classifications[0].quadrant).toBe("howto");
			expect(report.quadrantCounts.howto).toBe(1);
		});

		it("classifies reference by path", () => {
			const refDir = join(tempDir, "reference");
			mkdirSync(refDir);
			writeFileSync(join(refDir, "api.md"), "# API\n\nFunction reference.\n");
			const report = scanDocs(tempDir);
			expect(report.classifications[0].quadrant).toBe("reference");
			expect(report.quadrantCounts.reference).toBe(1);
		});

		it("classifies explanation by path", () => {
			const expDir = join(tempDir, "explanation");
			mkdirSync(expDir);
			writeFileSync(
				join(expDir, "architecture.md"),
				"# Architecture\n\nWhy we chose this.\n",
			);
			const report = scanDocs(tempDir);
			expect(report.classifications[0].quadrant).toBe("explanation");
			expect(report.quadrantCounts.explanation).toBe(1);
		});

		it("classifies index.md as a landing page", () => {
			const tutorialsDir = join(tempDir, "tutorials");
			mkdirSync(tutorialsDir);
			writeFileSync(
				join(tutorialsDir, "index.md"),
				"# Tutorials\n\nLearning-oriented lessons.\n\n## Documents in this section\n\n- [Getting Started](getting-started.md)\n- [Creating a Plugin](creating-a-plugin.md)\n\n## Related sections\n\n- [How-to Guides](../how-to/index.md)\n\n## For agents\n\nKeep this page in sync.\n",
			);
			const report = scanDocs(tempDir);
			expect(report.classifications[0].quadrant).toBe("tutorial");
			expect(report.classifications[0].isLandingPage).toBe(true);
			expect(report.classifications[0].issues.length).toBe(0);
		});

		it("does not penalize short landing pages with required structure", () => {
			const howtoDir = join(tempDir, "how-to");
			mkdirSync(howtoDir);
			writeFileSync(
				join(howtoDir, "index.md"),
				"# How-to Guides\n\nProblem-oriented recipes that help you complete specific tasks.\n\n## Documents in this section\n\n- [A](a.md)\n- [B](b.md)\n\n## Related sections\n\n- [Tutorials](../tutorials/index.md)\n\n## For agents\n\nKeep this page in sync with the directory contents.\n",
			);
			const report = scanDocs(tempDir);
			expect(report.classifications[0].isLandingPage).toBe(true);
			const shortWarning = report.classifications[0].issues.find((i) =>
				i.message.includes("very short"),
			);
			expect(shortWarning).toBeUndefined();
		});

		it("classifies tutorial by content when path is ambiguous", () => {
			writeFileSync(
				join(tempDir, "guide.md"),
				"# Getting Started\n\nWe will learn how to use this tool. First, do x. Now, do y.\n\n```bash\nrun\n```\n",
			);
			const report = scanDocs(tempDir);
			expect(report.classifications[0].quadrant).toBe("tutorial");
		});

		it("classifies how-to by content", () => {
			writeFileSync(
				join(tempDir, "recipe.md"),
				"# How to Deploy\n\nIf you want to deploy, run these commands.\n",
			);
			const report = scanDocs(tempDir);
			expect(report.classifications[0].quadrant).toBe("howto");
		});

		it("classifies reference by content", () => {
			writeFileSync(
				join(tempDir, "cmd.md"),
				"# Commands\n\n- `start` - start the server\n- `stop` - stop the server\n",
			);
			const report = scanDocs(tempDir);
			expect(report.classifications[0].quadrant).toBe("reference");
		});

		it("flags short documents", () => {
			writeFileSync(join(tempDir, "short.md"), "# Hi\n");
			const report = scanDocs(tempDir);
			expect(
				report.classifications[0].issues.some(
					(i) => i.category === "completeness",
				),
			).toBe(true);
		});

		it("flags documents without headings", () => {
			writeFileSync(
				join(tempDir, "no-headings.md"),
				"Just some text without any structure.\n",
			);
			const report = scanDocs(tempDir);
			expect(
				report.classifications[0].issues.some((i) =>
					i.message.includes("No headings"),
				),
			).toBe(true);
		});

		it("skips node_modules and other ignored dirs", () => {
			const nmDir = join(tempDir, "node_modules");
			mkdirSync(nmDir);
			writeFileSync(join(nmDir, "readme.md"), "# Package\n");
			const report = scanDocs(tempDir);
			expect(report.totalFiles).toBe(0);
		});

		it("calculates totalWords correctly", () => {
			writeFileSync(
				join(tempDir, "words.md"),
				"# Title\n\none two three four five\n",
			);
			const report = scanDocs(tempDir);
			expect(report.totalWords).toBeGreaterThanOrEqual(5);
		});

		it("identifies gaps for missing quadrants", () => {
			// Only create tutorial docs
			const tutDir = join(tempDir, "tutorials");
			mkdirSync(tutDir);
			writeFileSync(join(tutDir, "tut.md"), "# Tutorial\n\nStep 1. Step 2.\n");
			const report = scanDocs(tempDir);
			expect(report.gaps.length).toBeGreaterThan(0);
			expect(report.gaps.some((g) => g.quadrant === "howto")).toBe(true);
			expect(report.gaps.some((g) => g.quadrant === "reference")).toBe(true);
			expect(report.gaps.some((g) => g.quadrant === "explanation")).toBe(true);
		});

		it("identifies landing page gaps", () => {
			const tutDir = join(tempDir, "tutorials");
			mkdirSync(tutDir);
			writeFileSync(join(tutDir, "lesson.md"), "# Lesson\n\nContent.\n");
			const report = scanDocs(tempDir);
			expect(report.gaps.some((g) => g.message.includes("landing page"))).toBe(
				true,
			);
		});
	});

	describe("formatReviewReport", () => {
		it("includes header and score", () => {
			const report: DocReviewReport = {
				docsDir: "/docs",
				totalFiles: 3,
				totalWords: 100,
				classifications: [],
				quadrantCounts: {
					tutorial: 1,
					howto: 1,
					reference: 1,
					explanation: 0,
					unknown: 0,
				},
				gaps: [],
				issues: [],
				score: 75,
			};
			const formatted = formatReviewReport(report);
			expect(formatted).toContain("Documentation Review");
			expect(formatted).toContain("75");
		});

		it("includes quadrant coverage section", () => {
			const report: DocReviewReport = {
				docsDir: "/docs",
				totalFiles: 1,
				totalWords: 50,
				classifications: [],
				quadrantCounts: {
					tutorial: 1,
					howto: 0,
					reference: 0,
					explanation: 0,
					unknown: 0,
				},
				gaps: [],
				issues: [],
				score: 80,
			};
			const formatted = formatReviewReport(report);
			expect(formatted).toContain("Quadrant Coverage");
			expect(formatted).toContain("Tutorials");
		});

		it("includes gaps when present", () => {
			const report: DocReviewReport = {
				docsDir: "/docs",
				totalFiles: 0,
				totalWords: 0,
				classifications: [],
				quadrantCounts: {
					tutorial: 0,
					howto: 0,
					reference: 0,
					explanation: 0,
					unknown: 0,
				},
				gaps: [
					{ quadrant: "tutorial", message: "No tutorials", priority: "high" },
				],
				issues: [],
				score: 50,
			};
			const formatted = formatReviewReport(report);
			expect(formatted).toContain("Gaps");
			expect(formatted).toContain("No tutorials");
		});

		it("includes issues when present", () => {
			const report: DocReviewReport = {
				docsDir: "/docs",
				totalFiles: 1,
				totalWords: 10,
				classifications: [
					{
						file: {
							path: "/docs/a.md",
							relativePath: "a.md",
							name: "a.md",
							content: "short",
							wordCount: 1,
							headingCount: 0,
							codeBlockCount: 0,
						},
						quadrant: "unknown",
						isLandingPage: false,
						confidence: 0.3,
						reason: "test",
						issues: [
							{
								severity: "error",
								message: "No headings",
								category: "structure",
							},
						],
					},
				],
				quadrantCounts: {
					tutorial: 0,
					howto: 0,
					reference: 0,
					explanation: 0,
					unknown: 1,
				},
				gaps: [],
				issues: [
					{ severity: "error", message: "No headings", category: "structure" },
				],
				score: 90,
			};
			const formatted = formatReviewReport(report);
			expect(formatted).toContain("Issues");
			expect(formatted).toContain("No headings");
		});
	});

	describe("generateLandingTemplate", () => {
		it("generates template for tutorial", () => {
			const template = generateLandingTemplate("tutorial");
			expect(template).toContain("Tutorials");
			expect(template).toContain("Documents in this section");
			expect(template).toContain("For agents");
			expect(template).toContain("Teaching a child to cook");
		});

		it("generates template for howto", () => {
			const template = generateLandingTemplate("howto");
			expect(template).toContain("How-to Guides");
			expect(template).toContain("recipe in a cookbook");
		});

		it("generates template for reference", () => {
			const template = generateLandingTemplate("reference");
			expect(template).toContain("Reference");
			expect(template).toContain("back of a food packet");
		});

		it("generates template for explanation", () => {
			const template = generateLandingTemplate("explanation");
			expect(template).toContain("Explanation");
			expect(template).toContain("culinary social history");
		});
	});

	describe("generateReorganizationPlan", () => {
		it("detects non-standard structure", () => {
			writeFileSync(join(tempDir, "random.md"), "# Random\n\nContent.\n");
			const plan = generateReorganizationPlan(tempDir);
			expect(plan.hasStandardStructure).toBe(false);
		});

		it("detects standard structure", () => {
			["tutorials", "how-to", "reference", "explanation"].forEach((d) => {
				mkdirSync(join(tempDir, d));
				writeFileSync(join(tempDir, d, "intro.md"), `# ${d}\n`);
			});
			const plan = generateReorganizationPlan(tempDir);
			expect(plan.hasStandardStructure).toBe(true);
		});

		it("suggests moves for misclassified files", () => {
			writeFileSync(
				join(tempDir, "deploy.md"),
				"# How to Deploy\n\nRun these commands.\n",
			);
			const plan = generateReorganizationPlan(tempDir);
			expect(plan.moves.length).toBeGreaterThan(0);
			expect(plan.moves[0].to).toContain("how-to");
		});

		it("suggests new README files for high-priority gaps", () => {
			writeFileSync(join(tempDir, "tut.md"), "# Tutorial\n\nStep 1.\n");
			const plan = generateReorganizationPlan(tempDir);
			expect(plan.newFiles.length).toBeGreaterThan(0);
			expect(plan.newFiles.some((f) => f.path.includes("README.md"))).toBe(
				true,
			);
		});
	});
});
