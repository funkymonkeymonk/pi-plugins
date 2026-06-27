# Creating a Plugin

In this tutorial you will create a minimal pi plugin from scratch and load it with pi.

## What you will build

A plugin named `pi-plugin-hello` that registers a single slash command `/hello`.

## Steps

1. Create the package directory and source file:

```bash
mkdir -p packages/pi-plugin-hello/src
cat > packages/pi-plugin-hello/src/index.ts <<'EOF'
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  pi.registerCommand("hello", {
    description: "Say hello",
    handler: async (_args, ctx) => {
      ctx.ui.notify("Hello from pi-plugin-hello!", "info");
    },
  });
}
EOF
```

This registers a slash command named `/hello` that shows a notification.

2. Add a `package.json`:

```bash
cat > packages/pi-plugin-hello/package.json <<'EOF'
{
  "name": "pi-plugin-hello",
  "version": "0.1.0",
  "description": "Minimal hello plugin",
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
  "devDependencies": {
    "@earendil-works/pi-coding-agent": "^0.75.0",
    "typescript": "^5.6.0"
  },
  "pi": {
    "extensions": ["./src/index.ts"]
  }
}
EOF
```

3. Add a `tsconfig.json`:

```bash
cat > packages/pi-plugin-hello/tsconfig.json <<'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
EOF
```

4. Register the plugin in the root `package.json` under `pi.extensions`.

5. Re-enter the devenv shell so the plugin is discovered:

```bash
devenv shell
pi-hello
```

6. Inside pi, run:

```
/hello
```

You should see a notification saying "Hello from pi-plugin-hello!". Notice that the plugin is loaded from the source file directly, so changes take effect after `/reload`.

## What you learned

- A plugin needs `src/index.ts`, `package.json`, `tsconfig.json`, and a `pi.extensions` entry.
- The devenv shell auto-discovers plugins from `packages/*/src/index.ts`.
- You can test a plugin in isolation with `pi-dev-ext <name>`.

## Next steps

- Read [Plugin Structure](../reference/plugin-structure.md) for all required files.
- Follow [How to Add a New Plugin to the Monorepo](../how-to/add-a-new-plugin.md) to finish wiring.
