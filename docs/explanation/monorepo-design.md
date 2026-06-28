# Monorepo Design

This repository is a monorepo of pi coding-agent plugins. All plugins share tooling, CI, and documentation standards while remaining independently publishable.

## Why a monorepo?

- **Shared tooling**: One Biome config, one Vitest config, one Dagger CI pipeline.
- **Cross-plugin development**: Changes that affect multiple plugins stay in a single PR.
- **Consistent release process**: Changesets version and publish packages together.
- **Easier local testing**: `pi-dev` merges every repo plugin into a single pi instance.

## Workspace layout

```
pi-plugins/
├── packages/pi-plugin-*   # Individual plugins
├── docs/                  # Monorepo-level documentation
├── dagger/                # Dagger CI module
├── devenv.nix             # Development environment
├── vitest.config.ts       # Shared test/coverage config
└── package.json           # Workspace root
```

## Plugin independence

Each plugin has its own:

- `package.json`
- `tsconfig.json`
- `README.md`
- `docs/` directory
- Version and changelog

Plugins declare their runtime dependencies and dev dependencies locally, but npm workspaces hoists shared packages.

## pi integration

The root `package.json` lists every plugin extension path under `pi.extensions`. When pi loads this project, it discovers and loads each `src/index.ts`.

The `devenv.nix` setup merges these extensions into a local `.devenv/pi-agent` directory so development does not pollute the global `~/.pi/agent` config.
