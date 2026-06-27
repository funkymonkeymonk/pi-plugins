# How to Search for Repos

This guide shows how to search the filesystem for directories or git repositories to add to context.

## Steps

1. Ask the agent to search:

```
Find all my "api" repos
```

2. The agent calls `search_repos` with your query and returns matching directories.

3. Add one of the results:

```
Add /Users/monkey/src/my-api to the context
```

The agent calls `add_repo` with the path.

## Search roots

By default the tool searches under `$HOME` and `/Users`. Roots are stored in the session state and restored on resume.

## Limit results

Ask the agent to limit the search:

```
Search for "api" repos and return at most 5 results
```

## See also

- [Tools Reference](../reference/tools.md)
