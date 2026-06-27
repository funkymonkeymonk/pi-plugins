# How to Manage devenv Processes

This guide shows how to start, stop, and inspect devenv processes.

## Steps

1. Start all processes:

```bash
/devenv up
```

2. List running processes:

```bash
/devenv processes
```

3. Stop all processes:

```bash
/devenv down
```

For a specific process, use:

```bash
/devenv process logs <name>
```

## When to use

Use this when your project has long-running services defined in `devenv.nix`.

## See also

- [How to Run a devenv Task](run-a-task.md)
- [Commands Reference](../reference/commands.md)

## Additional notes

Process logs are streamed from devenv. Use the logs command to debug startup failures without leaving the chat interface.
