# Agent Instructions — pi-plugin-repos

This package adds multi-repo context management to pi.

## Architecture

- `src/index.ts` — extension entry point, state persistence, system-prompt injection
- `src/tools.ts` — LLM-callable tools
- `src/commands.ts` — slash commands and interactive UI wiring
- `src/commands-logic.ts` — pure command helpers (testable, no TUI deps)
- `src/tui/browser.ts` — interactive filesystem browser component
- `src/tui/browser-render.ts` — pure rendering function for the browser
- `src/repo-utils.ts` — filesystem and git helpers

## TDD workflow

1. Write a failing test in `src/**/*.test.ts`.
2. Implement the minimum change.
3. Run `npm run test` from this package or `npm run test:coverage` from root.
4. Refactor.

## Testing guidance

- **Pure logic**: test `commands-logic.ts` directly.
- **Tools**: mock `ExtensionAPI`, call `registerTools(mockPi, deps)`, then invoke
  `mockPi.tools.get("...").execute(...)`.
- **Rendering**: test `renderBrowser` with a fake theme object; do not instantiate
  the full `RepoBrowserComponent` in unit tests.
- **Filesystem helpers**: use `mkdtempSync` under `os.tmpdir()` and clean up in
  `afterEach`.

## Coverage

This package must not reduce overall repo coverage below the thresholds in the
root `vitest.config.ts`. After changing code, run:

```bash
cd /path/to/repo
npm run test:coverage
```

If coverage drops, add tests for the new or changed behavior.
