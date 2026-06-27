# Design

pi-plugin-repos makes it easier to work across multiple codebases in a single pi session.

## Why multi-repo context matters

pi sessions start from the current working directory. When a task spans multiple repositories, the agent lacks awareness of the other projects. Registering repos explicitly injects their `AGENTS.md` and `README.md` into the system prompt and provides tools scoped to those directories.

## State persistence

Active repos are saved as custom session entries via `pi.appendEntry`. They are restored on session resume, fork, and tree navigation.

## Separation of concerns

- `repo-utils.ts` handles filesystem and git detection.
- `commands-logic.ts` contains pure command helpers for testing.
- `tui/browser-render.ts` renders the browser UI independent of input handling.
- `index.ts` wires state, events, tools, and context injection.
