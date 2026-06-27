# How to Release a Plugin

This guide shows you how to publish plugin updates using changesets.

## Steps

1. Make your code changes and ensure `devenv tasks run check:all` passes.
2. Add a changeset describing the change:

   ```bash
   npx changeset add
   ```

3. Commit the generated `.changeset/*.md` file with your code changes.
4. When ready to release, version the packages:

   ```bash
   npm run version-packages
   ```

5. Review the updated `CHANGELOG.md` and version bumps.
6. Publish to npm:

   ```bash
   npm run publish-packages
   ```

## CI automation

The repository uses Dagger for CI. The release workflow runs the full CI pipeline and then publishes via changesets.

## See also

- [Add a New Plugin to the Monorepo](add-a-new-plugin.md)
