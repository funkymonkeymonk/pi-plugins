import { describe, expect, it } from "vitest";
import { resolveProject } from "./tools.js";

describe("devenv tools", () => {
	describe("resolveProject", () => {
		it("returns explicit project path when provided", () => {
			expect(resolveProject("/some/project", "/cwd")).toBe("/some/project");
		});

		it("falls back to cwd when project is undefined", () => {
			expect(resolveProject(undefined, "/cwd")).toBe("/cwd");
		});

		it("falls back to cwd when project is empty string", () => {
			expect(resolveProject("", "/cwd")).toBe("/cwd");
		});
	});
});
