# How to Add a New Plugin to the Monorepo

This guide shows you how to add a new plugin package to the monorepo so it is built, tested, linted, and loaded by pi.

## Steps

1. Create the package under `packages/pi-plugin-<name>/`.
2. Add the required files:
   - `src/index.ts` — extension entry point
   - `package.json` — with `pi.extensions` pointing to `src/index.ts`
   - `tsconfig.json` — extends the standard TypeScript options
   - `README.md` — plugin overview
3. Add the plugin to the root `package.json` `pi.extensions` array.
4. Ensure the root `package.json` `workspaces` field includes `packages/*`.
5. Run `npm install` so the workspace is linked.
6. Run the quality checks:

   ```bash
   devenv tasks run check:all
   ```

7. Add a changeset if the plugin should be published:

   ```bash
   npx changeset add
   ```

## Verification

- `devenv tasks run check:all` passes.
- `pi-dev` loads the plugin and its commands/tools are visible.

## See also

- [Creating a Plugin](../tutorials/creating-a-plugin.md)
- [Plugin Structure](../reference/plugin-structure.md)
