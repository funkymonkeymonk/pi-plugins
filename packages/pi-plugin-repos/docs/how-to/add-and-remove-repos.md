# How to Add and Remove Repos

This guide shows how to manage the active multi-repo context.

## Add a repo

Add a specific path:

```bash
/repos-add /path/to/repo
```

If the path is a git repository, it is registered as type `git`; otherwise it is registered as `directory`.

## Add the current directory

```bash
/repos-add
```

This registers the current working directory.

## Remove a repo

By path or name:

```bash
/repos-remove /path/to/repo
```

Or run interactively:

```bash
/repos-remove
```

A selector appears. Choose the repo and press Enter.

## Clear all repos

```bash
/repos-clear
```

Confirm the prompt to remove every registered repo.

## See also

- [Commands Reference](../reference/commands.md)
- [Tools Reference](../reference/tools.md)
