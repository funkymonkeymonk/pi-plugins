# Commands Reference

pi-plugin-devenv provides slash commands for devenv interaction.

## `/devenv tasks`

Lists devenv tasks.

```bash
/devenv tasks
```

## `/devenv run <task>`

Runs a task.

```bash
/devenv run test
```

## `/devenv up`

Starts devenv processes.

```bash
/devenv up
```

## `/devenv down`

Stops devenv processes.

```bash
/devenv down
```

## `/devenv processes`

Lists running processes.

```bash
/devenv processes
```

## `/devenv process logs <name>`

Shows logs for a process.

```bash
/devenv process logs postgres
```

## Additional notes

Command names mirror devenv CLI conventions. If you are familiar with devenv, the slash commands should feel natural.
