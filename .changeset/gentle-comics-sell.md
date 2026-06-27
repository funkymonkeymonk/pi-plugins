---
"pi-plugin-repos": minor
---

Initial release of pi-plugin-repos, a pi extension for multi-repo context management.

- Interactive filesystem browser (`/repos`) to navigate and add directories/repos to context.
- LLM-callable tools: `list_repos`, `add_repo`, `remove_repo`, `search_repos`, `read_repo_file`.
- Automatic injection of registered repo `AGENTS.md` and `README.md` into the system prompt.
- Session-persisted active repo list with status indicator.
