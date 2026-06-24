---
"pi-plugin-yaks": patch
"pi-plugin-devenv": patch
"pi-plugin-sessions": patch
"pi-plugin-docs": patch
---

Initial test suite, CI pipeline, and publish setup

- Added vitest test suites for all packages
- Fixed TypeScript type errors across all packages
- Fixed `typebox` dependency name (was incorrectly `@sinclair/typebox`)
- Fixed unclosed template literal in `pi-plugin-docs/src/scanner.ts`
- Fixed missing variable declarations in `scanner.ts` `checkIssues` function
- Fixed `formatYakTree` character-spreading bug
- Fixed `Theme` import path (from `pi-coding-agent` instead of `pi-tui`)
- Fixed `SelectList` theme objects to include required `scrollInfo` and `noMatch`
- Fixed `getLeafId()` null handling in sessions plugin
- Fixed content type narrowing in sessions commands
- Added Dagger CI pipeline with build, test, typecheck, and publish jobs
- Added Changesets for independent semver versioning
- Added GitHub Actions workflows for CI and release
