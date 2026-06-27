# Getting Started with pi-plugin-yaks

This tutorial introduces yak management inside pi.

## Steps

1. Open pi in a repository that uses yaks:

```bash
pi
```

2. List yaks:

```bash
/yaks
```

3. Start working on a yak:

```bash
/yaks start "add auth"
```

Notice how the yak state changes to `wip`. You can now associate your session with this yak.

## What you learned

- `/yaks` lists available yaks.
- `/yaks start` claims a yak so other agents know you are working on it.

## Next steps

- Mark a yak done with `/yaks done`.

## Additional notes

After you finish this tutorial, try adding a second yak and switching between them. This builds familiarity with the claim and release workflow.

Notice that the yak state changes to wip after you run start.
