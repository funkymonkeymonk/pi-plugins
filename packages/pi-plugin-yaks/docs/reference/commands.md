# Commands Reference

pi-plugin-yaks provides slash commands for yak management.

## `/yaks`

Lists yaks in the current repository.

```bash
/yaks
```

## `/yaks add "name"`

Creates a new yak.

```bash
/yaks add "improve coverage"
```

## `/yaks start "name"`

Claims a yak as work in progress.

```bash
/yaks start "improve coverage"
```

## `/yaks done "name"`

Marks a yak as completed.

```bash
/yaks done "improve coverage"
```

## `/yaks sync`

Synchronizes yak state with the remote refs.

```bash
/yaks sync
```

## Additional notes

All commands operate on the repository associated with the current pi session. If you switch repositories, run the command again in the new context.
