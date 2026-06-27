# How to Manage Yaks

This guide shows how to add, start, finish, and sync yaks.

## Steps

1. Add a new yak:

```bash
/yaks add "refactor scanner"
```

2. Claim the yak before working:

```bash
/yaks start "refactor scanner"
```

3. When finished, mark it done:

```bash
/yaks done "refactor scanner"
```

4. Sync with the remote refs:

```bash
/yaks sync
```

## When to use

Use these commands when tracking work across agents and repositories.

## See also

- [Commands Reference](../reference/commands.md)
- [Tools Reference](../reference/tools.md)

## Additional notes

When naming yaks, use concise action-oriented phrases. Good names make it clear what the yak delivers and help triage scripts pick the right work.
