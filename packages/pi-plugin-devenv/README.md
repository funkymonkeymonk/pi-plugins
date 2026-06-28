# pi-plugin-devenv

Pi plugin for interacting with [devenv](https://devenv.sh) developer environments.

## Features

Auto-detects devenv projects in the current working directory and provides tools for the agent to:

- **Environment info** — list packages, scripts, tasks, env vars, and inputs
- **Tasks** — list and run devenv tasks (`devenv tasks run`)
- **Processes** — start, stop, restart, list, and get logs for managed processes
- **Testing** — run devenv tests (`devenv test`)
- **Building** — build the environment or specific attributes
- **Maintenance** — update inputs and garbage collect

## Output logs

Every devenv CLI invocation writes the combined stdout and stderr to a temporary log file. The path is returned in the tool result, so the agent (or user) can read the full output on demand with the standard `read` tool — regardless of whether the command succeeded or failed.

This is especially useful when a task like `check:lint` fails: the tool result shows the exit code and a stderr preview, and the agent can `read` the log path for the complete output.

## Tools

| Tool | Description |
|------|-------------|
| `devenv_info` | Show environment info |
| `devenv_tasks_list` | List available tasks |
| `devenv_tasks_run` | Run a task by name |
| `devenv_test` | Run devenv tests |
| `devenv_build` | Build environment or attribute |
| `devenv_up` | Start processes (background by default) |
| `devenv_down` | Stop all background processes |
| `devenv_processes_list` | List process status |
| `devenv_processes_start` | Start a process (or all) |
| `devenv_processes_stop` | Stop a process (or all) |
| `devenv_processes_restart` | Restart a process |
| `devenv_processes_logs` | Get logs for a process |
| `devenv_update` | Update devenv.lock inputs |
| `devenv_gc` | Garbage collect old generations |

## Slash Commands

| Command | Description |
|---------|-------------|
| `/devenv-task` | Interactive TUI to browse and run devenv tasks |

### `/devenv-task`

Opens an interactive overlay listing all devenv tasks:

- **↑↓** — Navigate tasks
- **Enter** — Run selected task
- **x** — Toggle "exclude from context" mode
- **Esc** — Cancel

**Exclude from context mode** (`⦿ excluded`): Runs the task silently — only a brief notification is shown. Useful for noisy tasks (builds, tests) where you don't want the full output cluttering your session.

**Include in context mode** (`◉ included`): Routes the task through the agent as a proper tool call. You see it in the chat the same way as if the LLM had invoked `devenv_tasks_run` — with the tool card, streaming output, and the result in the conversation context. The LLM may briefly acknowledge when done.

You can also filter tasks by passing a query:
```
/devenv-task lint       # Filter to tasks matching "lint"
/devenv-task -x lint    # Filter + exclude from context
/devenv-task --exclude  # Start with exclude mode pre-enabled
```

If only one task matches a filter query, it runs immediately without opening the picker.

## Usage

The plugin auto-detects devenv projects. To test locally:

```bash
pi-dev-ext pi-plugin-devenv
```

Or run with all plugins:

```bash
pi-all
```
