# Commands and Tasks Reference

This reference lists the devenv scripts and tasks available in this repository.

## Scripts

Scripts are available inside the `devenv shell`.

| Script | Purpose |
|--------|---------|
| `pi-all` | Run pi with all repo plugins merged into local config. |
| `pi-yaks` | Run pi with only `pi-plugin-yaks`. |
| `pi-sessions` | Run pi with only `pi-plugin-sessions`. |
| `pi-docs` | Run pi with only `pi-plugin-docs`. |
| `pi-devenv` | Run pi with only `pi-plugin-devenv`. |
| `pi-op` | Run pi with only `pi-plugin-op`. |
| `pi-dev` | Low-level: run pi with merged dev config. |
| `pi-dev-ext <name>` | Run pi with a single repo extension directly. |
| `pi-dev-setup` | Rebuild the merged `.devenv/pi-agent` directory. |
| `tc` | Typecheck all packages. |

## Devenv tasks

| Task | Purpose |
|------|---------|
| `check:lint` | Lint and typecheck all packages. |
| `check:test` | Run unit tests across all packages. |
| `check:coverage` | Run tests with coverage thresholds. |
| `check:all` | Run lint, typecheck, coverage, and build. |
| `pi:dev` | Launch pi with all plugins. |
| `pi:dev-yaks` | Launch pi with `pi-plugin-yaks`. |
| `pi:dev-sessions` | Launch pi with `pi-plugin-sessions`. |
| `pi:dev-docs` | Launch pi with `pi-plugin-docs`. |
| `pi:dev-devenv` | Launch pi with `pi-plugin-devenv`. |
| `pi:dev-op` | Launch pi with `pi-plugin-op`. |
| `pi:clean` | Remove the merged `.devenv/pi-agent` directory. |

## npm scripts

| Script | Purpose |
|--------|---------|
| `npm run lint` | Lint all packages. |
| `npm run typecheck --workspaces` | Typecheck all packages. |
| `npm test` | Run all tests. |
| `npm run test:coverage` | Run tests with coverage. |
| `npm run build --workspaces` | Build all packages. |

## Example

Run lint, typecheck, tests, and coverage in one command:

```bash
devenv tasks run check:all
```
