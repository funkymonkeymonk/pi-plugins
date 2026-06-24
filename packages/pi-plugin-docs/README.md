# pi-plugin-docs

Pi plugin for managing documentation following the [Diátaxis](https://diataxis.fr) framework.

## Diátaxis Framework

Diátaxis identifies four distinct needs and four corresponding forms of documentation:

| Type | Orientation | Purpose | Example |
|------|-------------|---------|---------|
| **Tutorials** | Learning-oriented | Get a beginner started with practical steps | "From zero to shaving" |
| **How-to Guides** | Problem-oriented | Solve a specific problem | "How to integrate GitHub Actions" |
| **Reference** | Information-oriented | Describe the machinery | "API reference" |
| **Explanation** | Understanding-oriented | Explain the background | "Why we chose Temporal" |

## Features

- **Review**: Scan your docs directory and report Diátaxis coverage, gaps, and quality issues
- **Update**: Compare docs against a PR/branch/bookmark and suggest updates
- **Reorganize**: Generate and apply a Diátaxis-compliant directory structure

## Tools (for the agent)

- `docs_review` — Analyze docs for Diátaxis completeness
- `docs_update` — Update docs based on code changes in a PR/branch
- `docs_reorganize` — Reorganize docs directory to follow Diátaxis

## Commands (for the user)

- `/docs-review` — Review docs interactively with a TUI report
- `/docs-update <branch>` — Update docs based on branch changes
- `/docs-reorganize` — Interactive reorganization wizard

## Installation

```bash
pi install git:github.com/funkymonkeymonk/pi-plugins
```

## License

MIT
