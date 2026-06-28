import { describe, expect, it } from "vitest";
import { buildContent, resolveProject } from "./tools.js";

describe("devenv tools", () => {
	describe("buildContent", () => {
		const base = {
			exitCode: 0,
			stdout: "task output",
			stderr: "",
			outputFilePath: "/tmp/devenv-123/output.log",
		};

		it("returns stdout with log path on success", () => {
			const content = buildContent(base, "devenv tasks run test");
			expect(content).toHaveLength(1);
			expect(content[0].text).toContain("task output");
			expect(content[0].text).toContain(
				"[full output: read /tmp/devenv-123/output.log]",
			);
		});

		it("shows failure details and log path on error", () => {
			const content = buildContent(
				{ ...base, exitCode: 1, stderr: "lint failed" },
				"devenv tasks run lint",
			);
			expect(content[0].text).toContain("failed (exit 1)");
			expect(content[0].text).toContain("lint failed");
			expect(content[0].text).toContain("read /tmp/devenv-123/output.log");
		});

		it("still exposes log path when stdout is empty", () => {
			const content = buildContent(
				{ ...base, stdout: "" },
				"devenv tasks run quiet",
			);
			expect(content[0].text).toContain(
				"[full output: read /tmp/devenv-123/output.log]",
			);
		});
	});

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
