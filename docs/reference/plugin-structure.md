# Plugin Structure

Every plugin in this monorepo follows the same layout.

## Required files

| File | Purpose |
|------|---------|
| `src/index.ts` | Extension entry point. Exports a default factory function receiving `ExtensionAPI`. |
| `package.json` | Package metadata, scripts, dependencies, and `pi.extensions` configuration. |
| `tsconfig.json` | TypeScript compiler options. |
| `README.md` | Plugin overview and usage. |

## Recommended files

| File | Purpose |
|------|---------|
| `src/tools.ts` | LLM-callable tool definitions. |
| `src/commands.ts` | Slash command definitions. |
| `src/types.ts` | Shared TypeScript types. |
| `src/**/*.test.ts` | Vitest unit tests. |
| `docs/` | Diátaxis documentation directory. |
| `AGENTS.md` | Agent instructions specific to the plugin. |

## package.json conventions

```json
{
  "name": "pi-plugin-example",
  "version": "0.1.0",
  "keywords": ["pi-package"],
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist", "src", "README.md"],
  "scripts": {
    "build": "tsc",
    "typecheck": "tsc --noEmit",
    "lint": "biome check src/",
    "test": "vitest run --root . src/"
  },
  "pi": {
    "extensions": ["./src/index.ts"]
  }
}
```

## Root registration

New plugins must be added to the root `package.json`:

```json
{
  "pi": {
    "extensions": [
      "./packages/pi-plugin-example/src/index.ts"
    ]
  }
}
```

## See also

- [Creating a Plugin](../tutorials/creating-a-plugin.md)
- [Add a New Plugin to the Monorepo](../how-to/add-a-new-plugin.md)
