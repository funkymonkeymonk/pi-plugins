# Documentation Standards

This reference defines the documentation layout and quadrant rules for this repository.

## Directory layout

```
docs/
├── tutorials/
├── how-to/
├── reference/
└── explanation/
```

Each plugin also has its own `docs/` directory with the same structure.

## Quadrant rules

| Quadrant | Orientation | File location |
|----------|-------------|---------------|
| Tutorials | Learning-oriented | `docs/tutorials/` |
| How-to | Goal-oriented | `docs/how-to/` |
| Reference | Information-oriented | `docs/reference/` |
| Explanation | Understanding-oriented | `docs/explanation/` |

## Content rules

- Each document serves exactly one quadrant.
- Tutorials use sequential steps and concrete outcomes.
- How-to guides solve a specific problem with numbered steps.
- Reference documents describe commands, options, APIs, and file structures.
- Explanation documents provide context and discuss alternatives.

## Cross-references

Documents should link to related content in other quadrants:

```markdown
> For a step-by-step introduction, see [Getting Started](../tutorials/getting-started.md).
> For command details, see [Commands Reference](../reference/commands.md).
```

## Validation

Run the built-in documentation review with:

```bash
PI_DEV_PLUGINS=pi-plugin-docs pi-dev
/docs-review
```
