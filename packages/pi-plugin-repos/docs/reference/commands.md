# Commands Reference

| Command | Arguments | Description |
|---------|-----------|-------------|
| `/repos` | none | Open interactive repo/directory browser. |
| `/repos-add` | `[path]` | Add a repo/directory to context. Defaults to cwd. |
| `/repos-remove` | `[path\|name]` | Remove a repo from context. Interactive if no argument. |
| `/repos-list` | none | List all active repos. |
| `/repos-clear` | none | Remove all repos from context after confirmation. |

## Browser shortcuts

| Key | Action |
|-----|--------|
| `↑` / `↓` | Navigate entries |
| `Enter` / `→` | Enter directory |
| `Backspace` / `←` | Go up |
| `/` | Filter current directory |
| `Space` / `a` | Add selected directory/repo |
| `r` | Remove selected directory/repo |
| `~` | Jump to home directory |
| `h` | Jump to root directory |
| `Esc` / `Ctrl+C` | Close browser |

## Example

Add the current directory and then list active repos:

```bash
/repos-add
/repos-list
```
