# pi-plugin-specs

Pi plugin for AI spec-driven development (SDD) planning mode.

Supports modern AI-first spec frameworks: **Spec Kit** (GitHub), **OpenSpec** (Fission-AI), and **Kiro**.

## Features

- **Planning mode** — Toggle with `/spec-mode` or `Ctrl+Alt+S`. When enabled, only spec/design/task artifacts can be written or edited.
- **AI-SDD templates** — Create specs from leading AI spec-driven development frameworks using the `spec_create` tool.
- **Configurable** — All defaults can be overridden via `.pi/settings.json` or `~/.pi/agent/settings.json`.

## Templates

### Spec Kit (GitHub SDD)

| Template | Purpose |
|----------|---------|
| `spec-kit` | Feature specification with user stories, requirements, success criteria |
| `spec-kit-plan` | Implementation plan with technical context, constitution check, project structure |
| `spec-kit-tasks` | Phased task list organized by user story with parallelization hints |
| `constitution` | Project constitution with complexity limits, principles, quality gates |

### OpenSpec (Fission-AI)

| Template | Purpose |
|----------|---------|
| `openspec` | Domain spec with requirements, scenarios, state model, invariants |
| `openspec-proposal` | Change proposal with intent, scope, risks, rollback plan |
| `openspec-design` | Technical design with architecture, decisions, API contracts |
| `openspec-tasks` | Implementation checklist with verification and documentation steps |

### Kiro

| Template | Purpose |
|----------|---------|
| `kiro` | Requirements spec with goals, non-goals, scenarios, acceptance criteria |
| `kiro-design` | Design document with decisions, components, data model, risks |
| `kiro-tasks` | Milestone-based task list with verification and post-implementation steps |

## Configuration

Add a `specs` key to your pi settings file:

```json
{
  "specs": {
    "specDir": "specs",
    "allowedPatterns": [
      "specs/**",
      ".specs/**",
      "openspec/**",
      "**/*spec.md",
      "**/spec.md",
      "**/plan.md",
      "**/tasks.md",
      "**/constitution.md",
      "**/proposal.md",
      "**/design.md",
      "**/requirements.md",
      "**/config.yaml"
    ],
    "blockedPatterns": [],
    "templates": [
      "spec-kit",
      "spec-kit-plan",
      "spec-kit-tasks",
      "openspec",
      "openspec-proposal",
      "openspec-design",
      "openspec-tasks",
      "kiro",
      "kiro-design",
      "kiro-tasks",
      "constitution"
    ]
  }
}
```

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `specDir` | string | `"specs"` | Default directory for spec files |
| `allowedPatterns` | string[] | See `config.ts` | Glob patterns for spec artifacts |
| `blockedPatterns` | string[] | `[]` | Patterns to block even if they match allowed |
| `templates` | string[] | All templates | Which templates to enable |

Project settings (`.pi/settings.json`) override global settings (`~/.pi/agent/settings.json`).

## Usage

### Commands

- `/spec-mode` — Toggle planning mode on/off
- `/specs` — Show current status and enabled templates

### Tools

- `spec_create` — Create a new spec artifact from a template
- `spec_list` — List existing spec files
- `spec_templates` — Show available templates

### Planning mode

When planning mode is active:

- `write` and `edit` calls to non-spec files are blocked
- The agent is prompted to create specs before implementation
- Use `/spec-mode` or `Ctrl+Alt+S` to exit planning mode and resume full access

## File Structure Examples

### Spec Kit

```
specs/
└── 001-user-login/
    ├── spec.md       # Feature specification
    ├── plan.md       # Implementation plan
    └── tasks.md      # Task list
constitution.md       # Project constitution
```

### OpenSpec

```
openspec/
├── specs/
│   └── auth/
│       └── spec.md
├── changes/
│   └── add-dark-mode/
│       ├── proposal.md
│       ├── design.md
│       ├── tasks.md
│       └── specs/
│           └── ui/
│               └── spec.md
└── config.yaml
```

### Kiro

```
specs/
├── requirements.md   # Feature requirements
├── design.md         # Technical design
└── tasks.md          # Implementation tasks
```
