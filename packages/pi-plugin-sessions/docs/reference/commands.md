# Commands Reference

pi-plugin-sessions provides slash commands for checkpoint and restore.

## `/checkpoint "name"`

Saves the current VCS state.

```bash
/checkpoint "before refactor"
```

## `/checkpoints`

Lists saved checkpoints.

```bash
/checkpoints
```

## `/restore "name"`

Restores the working tree to a checkpoint.

```bash
/restore "before refactor"
```

## `/fork "name"`

Creates a branch or workspace from a checkpoint.

```bash
/fork "before refactor" --workspace "refactor-wip"
```

## Additional notes

Checkpoints are stored locally. Share them with collaborators by pushing the underlying VCS refs or by exporting checkpoint metadata.

## Notes

All commands require a valid checkpoint name. Names are case-sensitive and should be descriptive enough to identify later.
