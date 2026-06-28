import { describe, expect, it } from "vitest";
import {
	DEFAULT_ALLOWED_PATTERNS,
	DEFAULT_BLOCKED_PATTERNS,
	DEFAULT_CONFIG,
	DEFAULT_SPEC_DIR,
	DEFAULT_TEMPLATES,
	mergeConfig,
	parseSpecsConfig,
} from "./config.js";

describe("config defaults", () => {
	it("has expected default spec dir", () => {
		expect(DEFAULT_SPEC_DIR).toBe("specs");
	});

	it("has AI-SDD default allowed patterns", () => {
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("specs/**");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("openspec/**");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/spec.md");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/plan.md");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/tasks.md");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/constitution.md");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/proposal.md");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/design.md");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/requirements.md");
		expect(DEFAULT_ALLOWED_PATTERNS).toContain("**/config.yaml");
	});

	it("has empty default blocked patterns", () => {
		expect(DEFAULT_BLOCKED_PATTERNS).toEqual([]);
	});

	it("has AI-SDD default templates", () => {
		expect(DEFAULT_TEMPLATES).toContain("spec-kit");
		expect(DEFAULT_TEMPLATES).toContain("spec-kit-plan");
		expect(DEFAULT_TEMPLATES).toContain("spec-kit-tasks");
		expect(DEFAULT_TEMPLATES).toContain("openspec");
		expect(DEFAULT_TEMPLATES).toContain("openspec-proposal");
		expect(DEFAULT_TEMPLATES).toContain("openspec-design");
		expect(DEFAULT_TEMPLATES).toContain("openspec-tasks");
		expect(DEFAULT_TEMPLATES).toContain("kiro");
		expect(DEFAULT_TEMPLATES).toContain("kiro-design");
		expect(DEFAULT_TEMPLATES).toContain("kiro-tasks");
		expect(DEFAULT_TEMPLATES).toContain("constitution");
	});

	it("DEFAULT_CONFIG merges all defaults", () => {
		expect(DEFAULT_CONFIG.specDir).toBe("specs");
		expect(DEFAULT_CONFIG.allowedPatterns).toEqual(DEFAULT_ALLOWED_PATTERNS);
		expect(DEFAULT_CONFIG.blockedPatterns).toEqual([]);
		expect(DEFAULT_CONFIG.templates).toEqual(DEFAULT_TEMPLATES);
	});
});

describe("parseSpecsConfig", () => {
	it("returns empty object for non-object input", () => {
		expect(parseSpecsConfig(null)).toEqual({});
		expect(parseSpecsConfig("string")).toEqual({});
		expect(parseSpecsConfig(42)).toEqual({});
	});

	it("parses all valid fields", () => {
		const input = {
			specDir: "custom-specs",
			allowedPatterns: ["*.custom"],
			blockedPatterns: ["*.tmp"],
			templates: ["spec-kit"],
		};
		expect(parseSpecsConfig(input)).toEqual(input);
	});

	it("ignores non-string array items", () => {
		const input = {
			allowedPatterns: ["*.md", 123, null, true],
		};
		expect(parseSpecsConfig(input)).toEqual({
			allowedPatterns: ["*.md"],
		});
	});

	it("ignores unknown fields", () => {
		const input = {
			specDir: "specs",
			unknownField: "value",
		};
		expect(parseSpecsConfig(input)).toEqual({ specDir: "specs" });
	});
});

describe("mergeConfig", () => {
	it("uses base values when no override", () => {
		const result = mergeConfig(DEFAULT_CONFIG, {});
		expect(result).toEqual(DEFAULT_CONFIG);
	});

	it("overrides specDir", () => {
		const result = mergeConfig(DEFAULT_CONFIG, { specDir: "custom" });
		expect(result.specDir).toBe("custom");
		expect(result.allowedPatterns).toEqual(DEFAULT_ALLOWED_PATTERNS);
	});

	it("overrides allowedPatterns", () => {
		const result = mergeConfig(DEFAULT_CONFIG, {
			allowedPatterns: ["*.only"],
		});
		expect(result.allowedPatterns).toEqual(["*.only"]);
	});
});
