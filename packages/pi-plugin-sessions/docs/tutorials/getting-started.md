# Getting Started with pi-plugin-sessions

This tutorial shows how to correlate a pi conversation with VCS state.

## Steps

1. Start a conversation:

```bash
pi
```

2. Create a checkpoint when you reach a useful state:

```bash
/checkpoint "before refactor"
```

3. Later, return to that point:

```bash
/restore "before refactor"
```

You will see the working tree reset to the checkpointed state.

## What you learned

- `/checkpoint` saves VCS state associated with the current session.
- `/restore` brings the working tree back to that state.

## Next steps

- Fork a workspace from a checkpoint with `/fork`.
