# pi-plugin-sessions

Correlate Pi coding agent sessions with version control state. Works with **git** and **[jj](https://jj-vcs.github.io/jj/)**.

## Why

Coding agents start every session from zero. When you `/fork` or `/tree` navigate in Pi, you lose the connection to what the code actually looked like at that point. This plugin captures VCS state at every turn, creating a **bidirectional map** between your conversation tree and your code history.

## Features

- **Auto-capture**: Every agent turn snapshots the current VCS state
- **Multi-backend**: Supports git commits and jj changes/bookmarks
- **Session timeline**: `/vcs-log` shows your conversation correlated with code history
- **Fork with state**: `/vcs-fork` creates a jj workspace or git branch from any session point
- **Checkpoint tool**: `vcs_checkpoint` lets the agent mark meaningful milestones

## Installation

```bash
# Requires jj (https://github.com/jj-vcs/jj) or git
pi install git:github.com/funkymonkeymonk/pi-plugins
```

Or for development:

```bash
cd packages/pi-plugin-sessions
pi -e ./src/index.ts
```

## Usage

### Tools (for the agent)

- `vcs_checkpoint` — Manually create a named checkpoint (e.g., after a refactoring)
- `vcs_state` — Show current VCS state (change id, bookmarks, commit hash)

### Commands (for the user)

- `/vcs-log` — Show session entries alongside their VCS snapshots
- `/vcs-fork` — Create a jj workspace or git branch from a session entry

### How it works

On every `turn_end`, the plugin silently runs:

```bash
# For jj repos
jj log --revisions @ --no-graph --template 'change_id.shortest()'

# For git repos
git rev-parse HEAD
```

The result is stored as a Pi session entry of type `pi-plugin-sessions`. When you view `/vcs-log`, you see:

```
[turn 3]  "Add rate limiting"          →  jj: mklz (main@origin)
[turn 5]  "Refactor auth middleware"   →  jj: pqrs (auth-refactor)
[turn 7]  "Fix flaky tests"            →  jj: tuvw
```

## Storage

Checkpoints are stored **in the Pi session file** (not in your repo). Each checkpoint is a `custom` session entry:

```json
{
  "type": "custom",
  "customType": "pi-plugin-sessions",
  "data": {
    "entryId": "abc123",
    "snapshot": {
      "type": "jj",
      "cwd": "/home/user/project",
      "revision": "mklz",
      "description": "Add rate limiting",
      "bookmarks": ["main@origin"]
    },
    "label": "before-refactor"
  }
}
```

This means:
- Checkpoints travel with your Pi session (via `/share`, `/export`, session files)
- No pollution of your git/jj history
- No hosted service required

## Integration with pi-plugin-yaks

When used together with `pi-plugin-yaks`:

- `yx start "my yak"` can create a jj workspace AND start a bound Pi session
- Yak completion archives the full session tree with VCS checkpoints into `.yaks/<slug>/`
- Cross-repo yaks capture independent VCS state per repository

## License

MIT
