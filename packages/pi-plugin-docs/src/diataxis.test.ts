import { describe, expect, it } from "vitest";
import {
	ANTI_PATTERNS,
	compass,
	getQualityChecklist,
	QUADRANT_INFO,
} from "./diataxis.js";

describe("diataxis", () => {
	describe("compass", () => {
		it("returns tutorial for action + acquisition", () => {
			expect(compass("action", "acquisition")).toBe("tutorial");
		});

		it("returns howto for action + application", () => {
			expect(compass("action", "application")).toBe("howto");
		});

		it("returns reference for cognition + application", () => {
			expect(compass("cognition", "application")).toBe("reference");
		});

		it("returns explanation for cognition + acquisition", () => {
			expect(compass("cognition", "acquisition")).toBe("explanation");
		});
	});

	describe("getQualityChecklist", () => {
		it("returns checklist items for tutorial", () => {
			const checklist = getQualityChecklist("tutorial");
			expect(checklist.length).toBeGreaterThan(0);
			expect(checklist.every((item) => item.startsWith("□"))).toBe(true);
			expect(checklist.some((item) => item.includes("A lesson"))).toBe(true);
		});

		it("returns checklist items for howto", () => {
			const checklist = getQualityChecklist("howto");
			expect(checklist.length).toBeGreaterThan(0);
			expect(checklist.some((item) => item.includes("A series of steps"))).toBe(
				true,
			);
		});

		it("returns checklist items for reference", () => {
			const checklist = getQualityChecklist("reference");
			expect(checklist.length).toBeGreaterThan(0);
			expect(checklist.some((item) => item.includes("Dry description"))).toBe(
				true,
			);
		});

		it("returns checklist items for explanation", () => {
			const checklist = getQualityChecklist("explanation");
			expect(checklist.length).toBeGreaterThan(0);
			expect(
				checklist.some((item) => item.includes("Discursive explanation")),
			).toBe(true);
		});
	});

	describe("QUADRANT_INFO", () => {
		it("has all four quadrants", () => {
			expect(Object.keys(QUADRANT_INFO).sort()).toEqual([
				"explanation",
				"howto",
				"reference",
				"tutorial",
			]);
		});

		it.each([
			"tutorial",
			"howto",
			"reference",
			"explanation",
		] as const)("%s has required metadata fields", (quadrant) => {
			const info = QUADRANT_INFO[quadrant];
			expect(info.label).toBeTruthy();
			expect(info.color).toBeTruthy();
			expect(info.description).toBeTruthy();
			expect(info.purpose).toBeTruthy();
			expect(info.form).toBeTruthy();
			expect(info.analogy).toBeTruthy();
			expect(info.answers).toBeTruthy();
			expect(info.orientedTo).toBeTruthy();
			expect(info.keyPrinciples.length).toBeGreaterThan(0);
			expect(info.language.length).toBeGreaterThan(0);
			expect(info.whatItIsNot.length).toBeGreaterThan(0);
			expect(info.qualityCriteria.length).toBeGreaterThan(0);
		});
	});

	describe("ANTI_PATTERNS", () => {
		it("has at least one anti-pattern", () => {
			expect(ANTI_PATTERNS.length).toBeGreaterThan(0);
		});

		it.each(ANTI_PATTERNS)("$name has required fields", (pattern) => {
			expect(pattern.name).toBeTruthy();
			expect(pattern.description).toBeTruthy();
			expect(pattern.quadrants.length).toBeGreaterThan(0);
			expect(pattern.fix).toBeTruthy();
		});
	});
});
