# Commands and Tasks Reference

This reference lists the devenv scripts and tasks available in this repository.

## Scripts

Scripts are available inside the `devenv shell`.

| Script | Purpose |
|--------|---------|
| `pi-dev` | Run pi with repo plugins merged into local config (all by default). |
| `pi-dev-ext <name>` | Run pi with a single repo extension directly (no config merge). |
| `pi-dev-setup` | Rebuild the merged `.devenv/pi-agent` directory. |

Use the `PI_DEV_PLUGINS` environment variable to filter which plugins load:

```bash
pi-dev                                    # all repo plugins
PI_DEV_PLUGINS=pi-plugin-yaks pi-dev      # one plugin only
PI_DEV_PLUGINS="pi-plugin-yaks,pi-plugin-docs" pi-dev   # multiple plugins
```

## Devenv tasks

| Task | Purpose |
|------|---------|
| `check:lint` | Lint and typecheck all packages. |
| `check:test` | Run unit tests across all packages. |
| `check:coverage` | Run tests with coverage thresholds. |
| `check:all` | Run lint, typecheck, coverage, and build. |
| `pi:dev` | Launch pi with repo plugins merged into local config. |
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
