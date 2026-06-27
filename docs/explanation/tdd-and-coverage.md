# TDD and Coverage

This project uses test-driven development and enforces code coverage thresholds.

## Test-driven development

Every change follows the red-green-refactor cycle:

1. **Red**: write a failing test that describes the desired behavior.
2. **Green**: implement the minimum code to make the test pass.
3. **Refactor**: clean up while keeping tests green.

This applies to utility functions, tool definitions, command logic, and pure render functions. UI wiring and TUI components should be kept thin; their pure parts are extracted and tested.

## Coverage thresholds

`vitest.config.ts` enforces global thresholds. CI fails if coverage drops below:

- Statements: 27%
- Branches: 30%
- Functions: 29%
- Lines: 27%

These thresholds will be raised as coverage improves.

## Handling UI-heavy code

Components that interact with the TUI are hard to unit test. The convention is to:

- Extract pure state transition functions into `*-logic.ts` modules.
- Extract pure render functions into `*-render.ts` modules.
- Test the extracted functions with fake theme/context objects.
- Keep the component class thin and focused on event handling.

## Running checks

```bash
devenv tasks run check:all
```

This runs lint, typecheck, tests with coverage, and build.
