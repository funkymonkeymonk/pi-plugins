# pi-plugin-yaks

Pi plugin for [yaks](https://github.com/mattwynne/yaks) (`yx`) discovery-tree task management.

## Features

- **Tools for the agent:** `yak_list`, `yak_add`, `yak_done`, `yak_start`, `yak_show`, `yak_move`, `yak_tag`, `yak_context`, `yak_sync`
- **Commands for the user:** `/yaks` (TUI tree view), `/yak-add`, `/yak-done`, `/yak-start`, `/yak-repos`
- **Multi-project support:** Work across multiple git repositories simultaneously
- **Deep `yx` integration:** Shells out to the `yx` binary — never reimplements or drifts from the CLI

## Prerequisites

The `yx` CLI must be installed and available in `$PATH`.

```bash
curl -fsSL https://raw.githubusercontent.com/mattwynne/yaks/main/install.sh | bash
```

## Usage

### Tools (agent)

The agent can manage yaks inline during a session:

- `yak_list` — List yaks. Options: `repo`, `filter` (`done`, `not-done`), `format` (`tree`, `json`)
- `yak_show` — Show details of a specific yak
- `yak_add` — Add a new yak. Options: `name`, `repo`, `under` (parent name)
- `yak_start` — Claim a yak (start / mark as wip)
- `yak_done` — Mark a yak as done
- `yak_move` — Move a yak in the tree. Options: `name`, `under` or `toRoot`
- `yak_tag` — Add or remove tags. Options: `name`, `tag`, `action` (`add` or `rm`)
- `yak_context` — Read or write yak context. Options: `name`, `text` (write)
- `yak_sync` — Sync yaks with remote

### Commands (user)

- `/yaks` — Open an interactive TUI tree view of all yaks across active repos
- `/yak-add <name>` — Quickly add a yak to the current repo
- `/yak-start <name>` — Quickly start a yak
- `/yak-done <name>` — Quickly mark a yak done
- `/yak-repos` — Manage active repositories (add, remove, list)

### Multi-project workflow

By default, the plugin operates on the current working directory. To work across repos:

```
/yak-repos add ~/src/project-a
/yak-repos add ~/src/project-b
/yaks
```

The TUI will show all repos' yaks in a unified tree view.

## Installation

As a local pi package:

```bash
pi install git:github.com/funkymonkeymonk/pi-plugins
```

Or for development:

```bash
cd packages/pi-plugin-yaks
pi -e ./src/index.ts
```

## License

MIT