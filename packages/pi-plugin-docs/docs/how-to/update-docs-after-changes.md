# How to Update Documentation After Code Changes

This guide shows how to find which documentation needs updating after a code change.

## Steps

1. Check out the branch or PR you want to compare:

```bash
git checkout feature-branch
```

2. Run the update check from main:

```bash
/docs-update main
```

3. Review the Diátaxis quadrant recommendations for changed files.

The tool compares the current working tree against the specified branch and suggests which tutorials, how-to guides, reference, or explanation docs may need updates.

## When to use

Use this after you have made feature, bug-fix, or refactor changes and want to keep docs in sync.

## See also

- [Commands Reference](../reference/commands.md)
- [How to Reorganize Documentation](reorganize-docs.md)
