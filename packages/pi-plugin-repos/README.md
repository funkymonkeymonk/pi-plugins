# pi-plugin-repos

A pi extension for managing multi-repo context. Search and navigate your filesystem to add repositories and directories into the active working context, making it easier to work across multiple projects at once.

## Features

- **Interactive file browser** (`/repos`) — navigate the filesystem with keyboard shortcuts, filter entries, and add/remove repos from context.
- **Search filesystem** (`search_repos` tool) — find directories or git repositories by name across configured search roots.
- **Auto context injection** — registered repos have their `AGENTS.md` and `README.md` injected into the system prompt.
- **Cross-repo tools** — LLM-callable tools to list, add, remove, search, and read files from registered repos.
- **Session persistence** — active repos are saved in the pi session and restored on resume.

## Commands

| Command | Description |
|--------|-------------|
| `/repos` | Open interactive repo/directory browser |
| `/repos-add [path]` | Add a repo/directory to context (defaults to cwd) |
| `/repos-remove [path\|name]` | Remove a repo from context (interactive if no argument) |
| `/repos-list` | List all active repos |
| `/repos-clear` | Remove all repos from context |

## Browser shortcuts

| Key | Action |
|-----|--------|
| `↑` / `↓` | Navigate entries |
| `Enter` / `→` | Enter directory |
| `Backspace` / `←` | Go to parent directory |
| `/` | Filter current directory |
| `Space` / `a` | Add selected directory/repo to context |
| `r` | Remove selected directory/repo from context |
| `~` | Jump to home directory |
| `h` | Jump to root directory |
| `Esc` / `Ctrl+C` | Close browser |

## Tools

The extension registers these LLM-callable tools:

- `list_repos` — list active repos
- `add_repo` — add a repo/directory by path
- `remove_repo` — remove a repo by name/path
- `search_repos` — search filesystem for directories/repos by name
- `read_repo_file` — read a file relative to a registered repo

## Configuration

Search roots default to `$HOME` and `/Users`. The roots are persisted in the session state alongside active repos.
