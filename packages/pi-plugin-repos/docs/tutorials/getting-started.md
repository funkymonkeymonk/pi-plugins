# Getting Started with pi-plugin-repos

In this tutorial you will add your first repository to the multi-repo context and use it across a pi session.

## Steps

1. Start pi with the plugin loaded:

```bash
PI_DEV_PLUGINS=pi-plugin-repos pi-dev
```

2. Add the current directory to the context:

```
/repos-add
```

This defaults to the current working directory. Notice that the status bar shows "1 repo" after the command runs.

3. Open the interactive browser to explore the filesystem:

```
/repos
```

4. Navigate with the arrow keys, press `Space` or `a` to add another directory, and `Esc` to close.

5. Ask the agent something about the active repositories:

```
List my active repos
```

The agent calls `list_repos` and describes each registered directory.

## What you learned

- `/repos-add` registers a directory or git repo.
- `/repos` opens a filesystem browser.
- Registered repos are injected into the system prompt automatically.
