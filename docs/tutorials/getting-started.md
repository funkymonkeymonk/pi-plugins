# Getting Started

In this tutorial you will set up the development environment and run pi with the repo plugins active.

## What you will learn

- How to enter the devenv shell
- How to run pi with all repo plugins
- How to verify the plugins loaded correctly

## Prerequisites

- Nix with flakes enabled
- `direnv` (optional but recommended)

## Steps

1. Enter the development shell:

```bash
devenv shell
```

Notice the banner lists the available repo plugins and devenv tasks.

2. Run pi with all repo plugins merged into your local config:

```bash
pi-all
```

3. Inside pi, list the available slash commands to confirm the plugins loaded:

```
/help
```

You should see commands from `pi-plugin-yaks`, `pi-plugin-sessions`, `pi-plugin-docs`, `pi-plugin-devenv`, `pi-plugin-op`, and `pi-plugin-repos`.

4. Try a plugin command:

```
/repos-list
```

You will see "No active repos" because you have not added any yet.

## Next steps

- Create your first plugin in [Creating a Plugin](creating-a-plugin.md).
- Learn the quality workflow in [How to Run Quality Checks](../how-to/run-quality-checks.md).
