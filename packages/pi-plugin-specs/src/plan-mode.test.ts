import { describe, expect, it } from "vitest";
import { canWriteInPlanMode, isSpecFile, matchPattern } from "./plan-mode.js";
import type { SpecsConfig } from "./types.js";

const TEST_CONFIG: SpecsConfig = {
	specDir: "specs",
	allowedPatterns: [
		"specs/**",
		".specs/**",
		"openspec/**",
		"**/*spec.md",
		"**/plan.md",
		"**/tasks.md",
		"**/constitution.md",
		"**/proposal.md",
		"**/design.md",
		"**/requirements.md",
		"**/config.yaml",
	],
	blockedPatterns: ["**/*.secret.md"],
	templates: ["spec-kit", "openspec"],
};

describe("matchPattern", () => {
	it("matches exact strings", () => {
		expect(matchPattern("hello.txt", "hello.txt")).toBe(true);
		expect(matchPattern("hello.txt", "goodbye.txt")).toBe(false);
	});

	it("matches * wildcard for single segment", () => {
		expect(matchPattern("foo.js", "*.js")).toBe(true);
		expect(matchPattern("foo/bar.js", "*.js")).toBe(false);
	});

	it("matches ** wildcard across segments", () => {
		expect(matchPattern("a/b/c.js", "**/*.js")).toBe(true);
		expect(matchPattern("c.js", "**/*.js")).toBe(true);
	});

	it("matches prefix wildcards", () => {
		expect(matchPattern("test_foo.py", "test_*.py")).toBe(true);
		expect(matchPattern("test.py", "test_*.py")).toBe(false);
	});

	it("matches suffix wildcards", () => {
		expect(matchPattern("foo_spec.rb", "*_spec.rb")).toBe(true);
		expect(matchPattern("spec.rb", "*_spec.rb")).toBe(false);
	});

	it("is case-insensitive", () => {
		expect(matchPattern("FOO.JS", "*.js")).toBe(true);
	});

	it("handles backslashes in paths", () => {
		expect(matchPattern("foo\\bar.js", "*.js")).toBe(false);
		expect(matchPattern("foo\\bar.js", "foo/*.js")).toBe(true);
	});
});

describe("isSpecFile", () => {
	it("returns true for files in specDir", () => {
		expect(isSpecFile("specs/readme.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("specs/nested/file.txt", TEST_CONFIG)).toBe(true);
	});

	it("returns true for files in .specs dir", () => {
		expect(isSpecFile(".specs/plan.md", TEST_CONFIG)).toBe(true);
	});

	it("returns true for files in openspec dir", () => {
		expect(isSpecFile("openspec/specs/auth/spec.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("openspec/config.yaml", TEST_CONFIG)).toBe(true);
	});

	it("returns true for spec.md anywhere", () => {
		expect(isSpecFile("src/features/auth/spec.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("docs/plan.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("tasks.md", TEST_CONFIG)).toBe(true);
	});

	it("returns true for requirements.md and design.md", () => {
		expect(isSpecFile("requirements.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("design.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("proposal.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("constitution.md", TEST_CONFIG)).toBe(true);
	});

	it("returns true for config.yaml", () => {
		expect(isSpecFile("openspec/config.yaml", TEST_CONFIG)).toBe(true);
	});

	it("returns false for non-spec files", () => {
		expect(isSpecFile("src/main.js", TEST_CONFIG)).toBe(false);
		expect(isSpecFile("README.md", TEST_CONFIG)).toBe(false);
		expect(isSpecFile("package.json", TEST_CONFIG)).toBe(false);
		expect(isSpecFile("src/components/Button.tsx", TEST_CONFIG)).toBe(false);
	});

	it("returns false for blocked patterns even if allowed", () => {
		expect(isSpecFile("internal.secret.md", TEST_CONFIG)).toBe(false);
	});

	it("handles paths with backslashes", () => {
		expect(isSpecFile("specs\\readme.md", TEST_CONFIG)).toBe(true);
		expect(isSpecFile("auth.md", TEST_CONFIG)).toBe(false);
	});
});

describe("canWriteInPlanMode", () => {
	it("allows spec files", () => {
		expect(canWriteInPlanMode("specs/plan.md", TEST_CONFIG)).toEqual({
			allowed: true,
		});
	});

	it("allows openspec files", () => {
		expect(
			canWriteInPlanMode("openspec/changes/dark-mode/proposal.md", TEST_CONFIG),
		).toEqual({ allowed: true });
	});

	it("allows constitution and requirements", () => {
		expect(canWriteInPlanMode("constitution.md", TEST_CONFIG)).toEqual({
			allowed: true,
		});
		expect(canWriteInPlanMode("requirements.md", TEST_CONFIG)).toEqual({
			allowed: true,
		});
	});

	it("blocks non-spec files with reason", () => {
		const result = canWriteInPlanMode("src/main.js", TEST_CONFIG);
		expect(result.allowed).toBe(false);
		expect(result.reason).toContain("Plan mode active");
		expect(result.reason).toContain("src/main.js");
	});
});
