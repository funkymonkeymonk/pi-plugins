# Getting Started with pi-plugin-docs

In this tutorial you will review a documentation directory for Diátaxis completeness.

## Steps

1. Ensure your project has a `docs/` directory with a few markdown files.

2. Start pi with the plugin:

```bash
PI_DEV_PLUGINS=pi-plugin-docs pi-dev
```

3. Run the review:

```bash
/docs-review
```

4. Read the score, quadrant counts, gaps, and issues.

You will see a breakdown of tutorials, how-to guides, reference, and explanation docs. Notice which quadrants are missing or underrepresented.

## What you learned

- `/docs-review` scans `docs/` and reports Diátaxis coverage.
- The plugin classifies documents into tutorials, how-to guides, reference, and explanation.

## Next steps

- Reorganize docs with `/docs-reorganize`.
- Update docs after code changes with `/docs-update <branch>`.

## Additional notes

Try running the review on a directory with mixed or missing quadrants to see how the gap analysis and anti-pattern detection work in practice.
