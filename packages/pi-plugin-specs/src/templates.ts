import type { SpecTemplate } from "./types.js";

export const SPEC_TEMPLATES: SpecTemplate[] = [
	{
		name: "spec-kit",
		label: "Spec Kit (GitHub SDD)",
		extensions: [".md"],
		render: (title) => {
			const slug = title
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/^-+|-+$/g, "");
			return `# Feature Specification: ${title}

**Feature Branch**: \`[###-${slug}]\`

**Created**: ${new Date().toISOString().split("T")[0]}

**Status**: Draft

## User Scenarios & Testing

### User Story 1 - [Brief Title] (Priority: P1)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value]

**Independent Test**: [How to test this independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]
2. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 2 - [Brief Title] (Priority: P2)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value]

**Independent Test**: [How to test this independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

### Edge Cases

- What happens when [boundary condition]?
- How does system handle [error scenario]?

## Requirements

### Functional Requirements

- **FR-001**: System MUST [specific capability]
- **FR-002**: System MUST [specific capability]
- **FR-003**: Users MUST be able to [key interaction]

### Key Entities

- **[Entity 1]**: [What it represents, key attributes]
- **[Entity 2]**: [What it represents, relationships]

## Success Criteria

### Measurable Outcomes

- **SC-001**: [Measurable metric, e.g., "Users can complete action in under 2 minutes"]
- **SC-002**: [Measurable metric, e.g., "System handles 1000 concurrent users"]

## Assumptions

- [Assumption about target users]
- [Assumption about scope boundaries]
- [Dependency on existing system/service]
`;
		},
	},
	{
		name: "spec-kit-plan",
		label: "Spec Kit — Implementation Plan",
		extensions: [".md"],
		render: (title) => {
			const slug = title
				.toLowerCase()
				.replace(/[^a-z0-9]+/g, "-")
				.replace(/^-+|-+$/g, "");
			return `# Implementation Plan: ${title}

**Branch**: \`[###-${slug}]\` | **Date**: ${new Date().toISOString().split("T")[0]} | **Spec**: [link]

**Input**: Feature specification from \`/specs/[###-${slug}]/spec.md\`

## Summary

[Primary requirement + technical approach]

## Technical Context

**Language/Version**: [e.g., Python 3.11, TypeScript 5.0 or NEEDS CLARIFICATION]
**Primary Dependencies**: [e.g., FastAPI, React or NEEDS CLARIFICATION]
**Storage**: [if applicable, e.g., PostgreSQL, files or N/A]
**Testing**: [e.g., pytest, Vitest or NEEDS CLARIFICATION]
**Target Platform**: [e.g., Linux server, iOS 15+ or NEEDS CLARIFICATION]
**Project Type**: [e.g., library/cli/web-service/mobile-app or NEEDS CLARIFICATION]
**Performance Goals**: [e.g., 1000 req/s, 60 fps or NEEDS CLARIFICATION]
**Constraints**: [e.g., <200ms p95, <100MB memory or NEEDS CLARIFICATION]
**Scale/Scope**: [e.g., 10k users, 1M LOC or NEEDS CLARIFICATION]

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

[Gates determined based on constitution file]

## Project Structure

### Documentation (this feature)

\`\`\`text
specs/[###-${slug}]/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output
\`\`\`

### Source Code (repository root)

\`\`\`text
src/
├── models/
├── services/
└── lib/

tests/
├── contract/
├── integration/
└── unit/
\`\`\`

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
`;
		},
	},
	{
		name: "spec-kit-tasks",
		label: "Spec Kit — Task List",
		extensions: [".md"],
		render: (title) => {
			return `# Tasks: ${title}

**Input**: Design documents from \`/specs/[###-feature-name]/\`

**Prerequisites**: plan.md (required), spec.md (required for user stories)

## Format: \`[ID] [P?] [Story] Description\`

- **[P]**: Can run in parallel
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create project structure per implementation plan
- [ ] T002 Initialize project with dependencies
- [ ] T003 [P] Configure linting and formatting tools

## Phase 2: Foundational (Blocking Prerequisites)

> **⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Setup database schema and migrations framework
- [ ] T005 [P] Implement authentication/authorization framework
- [ ] T006 [P] Setup API routing and middleware structure
- [ ] T007 Create base models/entities that all stories depend on

**Checkpoint**: Foundation ready

## Phase 3: User Story 1 - [Title] (Priority: P1) 🎯 MVP

**Goal**: [Brief description]
**Independent Test**: [How to verify independently]

### Tests for User Story 1 (OPTIONAL)

- [ ] T010 [P] [US1] Contract test for [endpoint]
- [ ] T011 [P] [US1] Integration test for [user journey]

### Implementation for User Story 1

- [ ] T012 [P] [US1] Create [Entity1] model
- [ ] T013 [P] [US1] Create [Entity2] model
- [ ] T014 [US1] Implement [Service] (depends on T012, T013)
- [ ] T015 [US1] Implement [endpoint/feature]
- [ ] T016 [US1] Add validation and error handling

**Checkpoint**: User Story 1 fully functional and testable independently

## Phase N: Polish & Cross-Cutting Concerns

- [ ] TXXX [P] Documentation updates in docs/
- [ ] TXXX Code cleanup and refactoring
- [ ] TXXX Performance optimization across all stories
- [ ] TXXX Security hardening
- [ ] TXXX Run quickstart.md validation

## Dependencies & Execution Order

- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
- **Polish (Final Phase)**: Depends on all desired user stories
`;
		},
	},
	{
		name: "openspec",
		label: "OpenSpec (Domain Spec)",
		extensions: [".md"],
		render: (title) => {
			return `# Spec: ${title}

## Requirements

### Requirement: [Primary Capability]
The system MUST [describe behavior].

#### Scenario: [Happy Path]
- GIVEN [initial state]
- WHEN [action occurs]
- THEN [expected outcome]
- AND [additional outcome]

#### Scenario: [Error Path]
- GIVEN [initial state with precondition]
- WHEN [invalid action]
- THEN [error outcome]

## State Model

- **[State 1]**: [description]
- **[State 2]**: [description]

## Invariants

- [Invariant 1]: [must always be true]
- [Invariant 2]: [must always be true]

## Notes

- [Design note or open question]
- [Constraint or dependency]
`;
		},
	},
	{
		name: "openspec-proposal",
		label: "OpenSpec — Change Proposal",
		extensions: [".md"],
		render: (title) => {
			return `# Proposal: ${title}

## Intent
[Why we're doing this. What problem does it solve?]

## Scope
- [What's in scope]
- [What's out of scope]

## Approach
[High-level technical or product approach]

## Risks
- [Risk 1] → [Mitigation]
- [Risk 2] → [Mitigation]

## Rollback Plan
[How to revert if this change causes issues]

## Affected Areas
- [Domain / component 1]
- [Domain / component 2]
`;
		},
	},
	{
		name: "openspec-design",
		label: "OpenSpec — Technical Design",
		extensions: [".md"],
		render: (title) => {
			return `# Design: ${title}

## Overview
[One-paragraph summary of the technical approach]

## Architecture

### Components
- **[Component 1]**: [responsibility]
- **[Component 2]**: [responsibility]

### Data Flow
1. [Step 1]
2. [Step 2]
3. [Step 3]

## Decisions

| Decision | Option Chosen | Alternatives Rejected | Rationale |
|----------|--------------|----------------------|-----------|
| [Decision 1] | [Choice] | [Alt A, Alt B] | [Why] |

## API / Interface

\`\`\`
[Contract, schema, or interface definition]
\`\`\`

## Open Questions
- [Question 1]
- [Question 2]
`;
		},
	},
	{
		name: "openspec-tasks",
		label: "OpenSpec — Task Checklist",
		extensions: [".md"],
		render: (title) => {
			return `# Tasks: ${title}

## 1. [Area / Component]
- [ ] 1.1 [Task description]
- [ ] 1.2 [Task description]
- [ ] 1.3 [Task description]

## 2. [Area / Component]
- [ ] 2.1 [Task description]
- [ ] 2.2 [Task description]

## 3. Verification
- [ ] 3.1 [Test or validation step]
- [ ] 3.2 [Test or validation step]

## 4. Documentation
- [ ] 4.1 Update relevant spec files
- [ ] 4.2 Update README / API docs
`;
		},
	},
	{
		name: "kiro",
		label: "Kiro — Requirements Spec",
		extensions: [".md"],
		render: (title) => {
			return `# Requirements: ${title}

## Context
[Background and motivation for this feature]

## Goals
- [Goal 1]
- [Goal 2]

## Non-Goals
- [Out of scope item 1]
- [Out of scope item 2]

## Requirements

### Functional
- REQ-001: [Requirement description]
- REQ-002: [Requirement description]
- REQ-003: [Requirement description]

### Non-Functional
- NFR-001: [Performance, security, or reliability requirement]
- NFR-002: [Performance, security, or reliability requirement]

## User Scenarios

### Scenario 1: [Name]
**Given** [state]
**When** [action]
**Then** [outcome]

### Scenario 2: [Name]
**Given** [state]
**When** [action]
**Then** [outcome]

## Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

## Dependencies
- [Dependency 1]
- [Dependency 2]

## Open Questions
- [Question 1]
- [Question 2]
`;
		},
	},
	{
		name: "kiro-design",
		label: "Kiro — Design Document",
		extensions: [".md"],
		render: (title) => {
			return `# Design: ${title}

## Summary
[One-paragraph overview of the technical solution]

## System Context
[Diagram or description of where this fits]

## Design Decisions

### Decision 1: [Topic]
**Chosen**: [Option]
**Rationale**: [Why]
**Trade-offs**: [What we give up]

### Decision 2: [Topic]
**Chosen**: [Option]
**Rationale**: [Why]
**Trade-offs**: [What we give up]

## Component Design

### [Component A]
**Responsibility**: [What it does]
**Interface**: [How others interact with it]
**Internals**: [Key implementation details]

### [Component B]
**Responsibility**: [What it does]
**Interface**: [How others interact with it]
**Internals**: [Key implementation details]

## Data Model

### [Entity 1]
- \`field1\`: [type] — [description]
- \`field2\`: [type] — [description]

### [Entity 2]
- \`field1\`: [type] — [description]

## Error Handling
- [Error scenario 1] → [Handling strategy]
- [Error scenario 2] → [Handling strategy]

## Testing Strategy
- Unit tests for [component]
- Integration tests for [flow]
- E2E tests for [journey]

## Risks & Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| [Risk 1] | High | [Mitigation] |
| [Risk 2] | Medium | [Mitigation] |
`;
		},
	},
	{
		name: "kiro-tasks",
		label: "Kiro — Implementation Tasks",
		extensions: [".md"],
		render: (title) => {
			return `# Tasks: ${title}

## Setup
- [ ] Initialize / scaffold project structure
- [ ] Configure tooling (lint, format, test)
- [ ] Set up CI / build pipeline

## Implementation

### Milestone 1: Foundation
- [ ] [Task 1.1 — specific and verifiable]
- [ ] [Task 1.2 — specific and verifiable]
- [ ] [Task 1.3 — specific and verifiable]

### Milestone 2: Core Feature
- [ ] [Task 2.1 — specific and verifiable]
- [ ] [Task 2.2 — specific and verifiable]
- [ ] [Task 2.3 — specific and verifiable]

### Milestone 3: Integration & Polish
- [ ] [Task 3.1 — specific and verifiable]
- [ ] [Task 3.2 — specific and verifiable]

## Verification
- [ ] All acceptance criteria from requirements met
- [ ] Manual QA completed
- [ ] Code review passed
- [ ] Documentation updated

## Post-Implementation
- [ ] Update living specs with implementation details
- [ ] Archive or close related issues
`;
		},
	},
	{
		name: "constitution",
		label: "Spec Kit — Constitution",
		extensions: [".md"],
		render: (title) => {
			return `# Constitution: ${title}

## Project Identity

**Name**: [Project name]
**Purpose**: [One-sentence mission]
**Tech Stack**: [Language, frameworks, key dependencies]

## Principles

1. [Principle 1 — e.g., "Simplicity over cleverness"]
2. [Principle 2 — e.g., "Specs before code"]
3. [Principle 3 — e.g., "Every feature must have independently testable user stories"]

## Complexity Limits

- **Max projects per repo**: [e.g., 3]
- **Max user stories per feature**: [e.g., 5]
- **Max entities per data model**: [e.g., 10]
- **Max dependencies per service**: [e.g., 5]

## Quality Gates

- All features MUST have a spec.md before implementation
- All user stories MUST be independently testable
- All tasks MUST include exact file paths
- All changes MUST pass the constitution check

## Conventions

- Branch naming: \`###-feature-name\`
- Spec location: \`specs/###-feature-name/\`
- Task IDs: \`T###\`
- Requirement IDs: \`FR-###\`
- Success Criteria IDs: \`SC-###\`

## Escalation

When a feature violates complexity limits, document justification in plan.md under Complexity Tracking.
`;
		},
	},
];

export function getTemplate(name: string): SpecTemplate | undefined {
	return SPEC_TEMPLATES.find((t) => t.name === name);
}

export function listTemplates(filter?: string[]): SpecTemplate[] {
	if (!filter || filter.length === 0) return SPEC_TEMPLATES;
	return SPEC_TEMPLATES.filter((t) => filter.includes(t.name));
}
