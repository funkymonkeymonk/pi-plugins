# Tools Reference

| Tool | Description |
|------|-------------|
| `list_repos` | List all active repositories and directories. |
| `add_repo` | Add a repo/directory by path. |
| `remove_repo` | Remove a repo by path or name. |
| `search_repos` | Search filesystem for directories or git repos by name. |
| `read_repo_file` | Read a file relative to a registered repo. |

## Tool details

### `add_repo`

Parameters:

- `path` — path to the directory or git repo.

### `search_repos`

Parameters:

- `query` — name or substring to search for.
- `max_results` — maximum results to return (default 20).

### `read_repo_file`

Parameters:

- `repo` — name or path of a registered repo.
- `file_path` — path relative to the repo root.

## Example

Add a repo and read a file from it:

```bash
add_repo({"path": "../other-project"})
read_repo_file({"repo": "other-project", "file_path": "README.md"})
```
