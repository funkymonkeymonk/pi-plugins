# Commands Reference

pi-plugin-docs provides slash commands that review and manage documentation.

## `/docs-review`

Scans a docs directory and reports Diátaxis coverage, issues, and score.

Example:

```bash
/docs-review
```

Output includes quadrant counts, missing quadrants, anti-patterns, and a numeric score.

## `/docs-reorganize`

Generates and applies a Diátaxis-compliant directory structure.

Example:

```bash
/docs-reorganize
```

## `/docs-update <branch>`

Compares the working tree against a branch and suggests doc updates.

Example:

```bash
/docs-update main
```

## Additional notes

Use the dry-run variants of commands when you want to preview changes before applying them to the working tree.

## Notes

Each command accepts an optional docsDir argument. When omitted, the plugin uses the project's docs directory.
