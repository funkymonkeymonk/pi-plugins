import { describe, expect, it } from "vitest";
import { getTemplate, listTemplates, SPEC_TEMPLATES } from "./templates.js";

describe("SPEC_TEMPLATES", () => {
	it("contains expected AI-SDD templates", () => {
		const names = SPEC_TEMPLATES.map((t) => t.name);
		expect(names).toContain("spec-kit");
		expect(names).toContain("spec-kit-plan");
		expect(names).toContain("spec-kit-tasks");
		expect(names).toContain("openspec");
		expect(names).toContain("openspec-proposal");
		expect(names).toContain("openspec-design");
		expect(names).toContain("openspec-tasks");
		expect(names).toContain("kiro");
		expect(names).toContain("kiro-design");
		expect(names).toContain("kiro-tasks");
		expect(names).toContain("constitution");
	});

	it("each template has required fields", () => {
		for (const t of SPEC_TEMPLATES) {
			expect(t.name).toBeTruthy();
			expect(t.label).toBeTruthy();
			expect(t.extensions.length).toBeGreaterThan(0);
			expect(typeof t.render).toBe("function");
		}
	});

	it("spec-kit template includes Feature Specification structure", () => {
		const t = getTemplate("spec-kit");
		expect(t).toBeDefined();
		const rendered = t?.render("User Login", "Authenticating users");
		expect(rendered).toContain("Feature Specification: User Login");
		expect(rendered).toContain("User Scenarios & Testing");
		expect(rendered).toContain("Requirements");
		expect(rendered).toContain("Success Criteria");
		expect(rendered).toContain("Assumptions");
		expect(rendered).toContain("FR-001");
		expect(rendered).toContain("SC-001");
	});

	it("spec-kit-plan template includes Implementation Plan structure", () => {
		const t = getTemplate("spec-kit-plan");
		expect(t).toBeDefined();
		const rendered = t?.render("Payment Gateway");
		expect(rendered).toContain("Implementation Plan: Payment Gateway");
		expect(rendered).toContain("Technical Context");
		expect(rendered).toContain("Constitution Check");
		expect(rendered).toContain("Project Structure");
		expect(rendered).toContain("Complexity Tracking");
	});

	it("spec-kit-tasks template includes phased task structure", () => {
		const t = getTemplate("spec-kit-tasks");
		expect(t).toBeDefined();
		const rendered = t?.render("Dark Mode");
		expect(rendered).toContain("Tasks: Dark Mode");
		expect(rendered).toContain("Phase 1: Setup");
		expect(rendered).toContain("Phase 2: Foundational");
		expect(rendered).toContain("Phase 3: User Story 1");
		expect(rendered).toContain("T001");
		expect(rendered).toContain("Checkpoint");
	});

	it("openspec template includes domain spec structure", () => {
		const t = getTemplate("openspec");
		expect(t).toBeDefined();
		const rendered = t?.render("Auth");
		expect(rendered).toContain("Spec: Auth");
		expect(rendered).toContain("Requirements");
		expect(rendered).toContain("Scenario:");
		expect(rendered).toContain("GIVEN");
		expect(rendered).toContain("WHEN");
		expect(rendered).toContain("THEN");
		expect(rendered).toContain("State Model");
		expect(rendered).toContain("Invariants");
	});

	it("openspec-proposal template includes proposal structure", () => {
		const t = getTemplate("openspec-proposal");
		expect(t).toBeDefined();
		const rendered = t?.render("Add Dark Mode");
		expect(rendered).toContain("Proposal: Add Dark Mode");
		expect(rendered).toContain("Intent");
		expect(rendered).toContain("Scope");
		expect(rendered).toContain("Approach");
		expect(rendered).toContain("Risks");
		expect(rendered).toContain("Rollback Plan");
	});

	it("openspec-design template includes design document structure", () => {
		const t = getTemplate("openspec-design");
		expect(t).toBeDefined();
		const rendered = t?.render("Theme System");
		expect(rendered).toContain("Design: Theme System");
		expect(rendered).toContain("Architecture");
		expect(rendered).toContain("Decisions");
		expect(rendered).toContain("API / Interface");
		expect(rendered).toContain("Open Questions");
	});

	it("openspec-tasks template includes checklist structure", () => {
		const t = getTemplate("openspec-tasks");
		expect(t).toBeDefined();
		const rendered = t?.render("Dark Mode");
		expect(rendered).toContain("Tasks: Dark Mode");
		expect(rendered).toContain("Verification");
		expect(rendered).toContain("Documentation");
	});

	it("kiro template includes requirements structure", () => {
		const t = getTemplate("kiro");
		expect(t).toBeDefined();
		const rendered = t?.render("Payment Gateway");
		expect(rendered).toContain("Requirements: Payment Gateway");
		expect(rendered).toContain("Goals");
		expect(rendered).toContain("Non-Goals");
		expect(rendered).toContain("REQ-001");
		expect(rendered).toContain("NFR-001");
		expect(rendered).toContain("Acceptance Criteria");
		expect(rendered).toContain("Dependencies");
	});

	it("kiro-design template includes design decisions", () => {
		const t = getTemplate("kiro-design");
		expect(t).toBeDefined();
		const rendered = t?.render("Payment Gateway");
		expect(rendered).toContain("Design: Payment Gateway");
		expect(rendered).toContain("Design Decisions");
		expect(rendered).toContain("Component Design");
		expect(rendered).toContain("Data Model");
		expect(rendered).toContain("Error Handling");
		expect(rendered).toContain("Testing Strategy");
		expect(rendered).toContain("Risks & Mitigations");
	});

	it("kiro-tasks template includes milestone structure", () => {
		const t = getTemplate("kiro-tasks");
		expect(t).toBeDefined();
		const rendered = t?.render("Payment Gateway");
		expect(rendered).toContain("Tasks: Payment Gateway");
		expect(rendered).toContain("Setup");
		expect(rendered).toContain("Milestone 1: Foundation");
		expect(rendered).toContain("Milestone 2: Core Feature");
		expect(rendered).toContain("Verification");
		expect(rendered).toContain("Post-Implementation");
	});

	it("constitution template includes project rules", () => {
		const t = getTemplate("constitution");
		expect(t).toBeDefined();
		const rendered = t?.render("My Project");
		expect(rendered).toContain("Constitution: My Project");
		expect(rendered).toContain("Project Identity");
		expect(rendered).toContain("Principles");
		expect(rendered).toContain("Complexity Limits");
		expect(rendered).toContain("Quality Gates");
		expect(rendered).toContain("Conventions");
		expect(rendered).toContain("Escalation");
	});
});

describe("getTemplate", () => {
	it("returns template by name", () => {
		expect(getTemplate("spec-kit")?.name).toBe("spec-kit");
		expect(getTemplate("openspec")?.name).toBe("openspec");
		expect(getTemplate("kiro")?.name).toBe("kiro");
	});

	it("returns undefined for unknown template", () => {
		expect(getTemplate("unknown")).toBeUndefined();
	});
});

describe("listTemplates", () => {
	it("returns all templates when no filter", () => {
		expect(listTemplates()).toEqual(SPEC_TEMPLATES);
	});

	it("filters by names", () => {
		const filtered = listTemplates(["spec-kit", "openspec"]);
		expect(filtered.map((t) => t.name)).toEqual(["spec-kit", "openspec"]);
	});

	it("returns empty array for unmatched filter", () => {
		expect(listTemplates(["unknown"])).toEqual([]);
	});
});
