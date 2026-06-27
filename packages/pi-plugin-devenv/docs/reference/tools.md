# Tools Reference

pi-plugin-devenv exposes LLM-callable tools for devenv operations.

## `devenvTasks`

Returns the task list.

```json
{}
```

## `devenvRun`

Runs a task.

```json
{ "task": "test" }
```

## `devenvUp`

Starts processes.

```json
{}
```

## `devenvDown`

Stops processes.

```json
{}
```

## `devenvProcesses`

Returns process status.

```json
{}
```

## `devenvProcessLogs`

Returns logs.

```json
{ "name": "postgres" }
```

## Additional notes

Tools accept the same arguments as their command-line equivalents. Errors are returned as structured objects so agents can handle them programmatically.

## Notes

Process tools return status objects with name, state, and uptime fields when available.
