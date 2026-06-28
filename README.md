# pi-plugins

A monorepo of plugins for the [pi coding agent](https://pi.dev).

## Packages

| Package | Description | Version |
|---------|-------------|---------|
| [`pi-plugin-yaks`](packages/pi-plugin-yaks) | Deep integration with [yaks](https://github.com/mattwynne/yaks) (`yx`) for discovery-tree task management | ![npm](https://img.shields.io/npm/v/pi-plugin-yaks) |
| [`pi-plugin-devenv`](packages/pi-plugin-devenv) | Interact with [devenv](https://devenv.sh) environments (tasks, processes, builds, tests) | ![npm](https://img.shields.io/npm/v/pi-plugin-devenv) |
| [`pi-plugin-sessions`](packages/pi-plugin-sessions) | Correlate Pi sessions with version control state (git, jj) | ![npm](https://img.shields.io/npm/v/pi-plugin-sessions) |
| [`pi-plugin-docs`](packages/pi-plugin-docs) | Diátaxis-style documentation management | ![npm](https://img.shields.io/npm/v/pi-plugin-docs) |

## Development

This repo uses npm workspaces. Install dependencies at the root:

```bash
npm install
```

### Local testing

Load a plugin directly:

```bash
pi -e ./packages/pi-plugin-yaks/src/index.ts
```

Or use the devenv scripts:

```bash
pi-dev                        # pi with all repo plugins
PI_DEV_PLUGINS=pi-plugin-yaks pi-dev   # pi with one plugin only
PI_DEV_PLUGINS="pi-plugin-yaks,pi-plugin-docs" pi-dev   # pi with multiple
pi-dev-ext pi-plugin-yaks     # pi with a single extension directly
```

### Running tests

```bash
npm test                 # all packages
npm test -- --reporter=verbose
```

### Building

```bash
npm run build            # compiles all packages to dist/
```

### Typechecking

```bash
npm run typecheck        # checks all packages (informational — pi types are runtime-only)
```

## Releasing

This repo uses [Changesets](https://github.com/changesets/changesets) for independent semver versioning. Each package versions independently.

### Making a change

After making changes, create a changeset:

```bash
npx changeset
```

Follow the prompts to select which packages changed and describe the change. This creates a `.changeset/*.md` file that should be committed with your PR.

### Version bumping

When changesets are merged to `main`, the release workflow automatically creates a "Version Packages" PR that bumps versions and updates changelogs. Merge that PR to trigger publishing.

### Manual publish (local)

If you need to publish manually:

```bash
# Build everything first
npm run build

# Version packages (consumes changesets)
npx changeset version

# Publish to npm
npx changeset publish
```

Or via Dagger:

```bash
dagger call publish --source=. --npm-token=env:NPM_TOKEN
```

## CI/CD

- **CI** (`.github/workflows/ci.yml`): Runs on every PR and push to `main` — tests, typecheck, and build via Dagger.
- **Release** (`.github/workflows/release.yml`): Runs on push to `main` — creates versioning PRs and publishes to npm via Changesets + Dagger.

## License

MIT
