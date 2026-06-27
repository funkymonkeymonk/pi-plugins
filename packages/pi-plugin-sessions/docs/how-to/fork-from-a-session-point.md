# How to Fork from a Session Point

This guide shows how to create a new workspace or branch from a saved session point.

## Steps

1. List available checkpoints:

```bash
/checkpoints
```

2. Fork a workspace from the checkpoint:

```bash
/fork "before refactor" --workspace "refactor-wip"
```

3. Switch to the new workspace and continue work.

The new workspace starts with the exact VCS state from the checkpoint, so you can experiment without affecting the original branch.

## When to use

Use this when you want to explore an alternative approach from a known-good state.

## See also

- [Commands Reference](../reference/commands.md)
- [Tools Reference](../reference/tools.md)
