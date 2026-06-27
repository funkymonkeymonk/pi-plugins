# Agent Instructions

This is a monorepo of pi coding-agent plugins. Every plugin lives under
`packages/pi-plugin-*` and is written in TypeScript.

## Development workflow (TDD)

Follow test-driven development for every change:

1. **Red**: write a failing test that describes the behavior you want.
2. **Green**: write the minimum implementation to make the test pass.
3. **Refactor**: clean up while keeping tests green.

This applies to:

- Pure utility functions
- Tool definitions (`tools.ts`) — mock `ExtensionAPI` and call `.execute(...)`
- Command logic (`commands.ts`) — extract pure helpers into a `*-logic.ts` module
  and test those; keep TUI wiring thin
- TUI components — separate rendering from state/input handling; test the render
  function with a fake theme

## Before finishing any change

Run the full quality gate:

```bash
devenv tasks run check:all
```

This runs lint, typecheck, tests with coverage thresholds, and build.

If you do not have devenv available, run the equivalent npm commands:

```bash
npm run lint
npm run typecheck --workspaces
npm run test:coverage
npm run build --workspaces
```

## Coverage rules

- Coverage is enforced by `vitest.config.ts` thresholds. A PR that lowers
  overall coverage below the thresholds will fail CI.
- Always run `npm run test:coverage` after making changes.
- If your change reduces coverage, add tests for the new code before committing.
- Prefer extracting pure functions from UI-heavy code so they are easy to test.
- Do not commit with lint warnings or type errors.

## Project conventions

- Use `biome` for linting and formatting. Auto-fix with `biome check --write`.
- Imports are sorted by Biome; do not fight the formatter.
- Avoid `any`. Use `unknown` and narrow, or define proper types.
- Each plugin has its own `package.json`, `tsconfig.json`, and `README.md`.
- New plugins must be registered in the root `package.json` `pi.extensions` list.
- Use changesets for releases (`npx changeset add`).
