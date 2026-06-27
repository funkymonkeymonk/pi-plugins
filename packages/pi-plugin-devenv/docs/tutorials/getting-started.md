# Getting Started with pi-plugin-devenv

This tutorial shows how to inspect and run devenv tasks from pi.

## Steps

1. Enter a devenv project:

```bash
cd my-project
```

2. Start pi:

```bash
pi
```

3. List tasks:

```bash
/devenv tasks
```

4. Run the test task:

```bash
/devenv run test
```

You will see the task output inline. Notice that you did not need to leave the chat to run the command.

## What you learned

- `/devenv tasks` lists available devenv tasks.
- `/devenv run` executes a task by name.

## Next steps

- Manage long-running processes with `/devenv up` and `/devenv down`.
