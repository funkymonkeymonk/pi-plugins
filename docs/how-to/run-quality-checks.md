# How to Run Quality Checks

This guide shows you how to run lint, typecheck, tests, and coverage for the monorepo.

## Full quality gate

Run everything with one devenv task:

```bash
devenv tasks run check:all
```

This executes:

1. `npm run lint` — Biome lint/format across all packages
2. `npm run typecheck --workspaces` — TypeScript type checking
3. `npm run test:coverage` — Unit tests with coverage thresholds
4. `npm run build --workspaces` — TypeScript build

## Individual checks

```bash
# Lint only
devenv tasks run check:lint

# Tests only
devenv tasks run check:test

# Tests with coverage thresholds
devenv tasks run check:coverage
```

## Coverage thresholds

Coverage is configured in `vitest.config.ts`. A pull request that lowers overall coverage below the thresholds will fail CI.

After making changes, always run:

```bash
npm run test:coverage
```

If coverage drops, add tests for the new code before committing.

## See also

- [TDD and Coverage](../explanation/tdd-and-coverage.md)
