# How to Run a devenv Task

This guide shows how to run devenv tasks from pi.

## Steps

1. List available tasks:

```bash
/devenv tasks
```

2. Run a specific task:

```bash
/devenv run check:lint
```

3. Inspect the output. If the task fails, fix the issue and rerun.

## When to use

Use this when you want to run quality checks or scripts without switching to a terminal.

## See also

- [How to Manage devenv Processes](manage-processes.md)
- [Commands Reference](../reference/commands.md)

## Additional notes

Tasks may have dependencies on other tasks or processes. If a task fails because a dependency is missing, start the required process first.
