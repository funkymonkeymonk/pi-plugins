# pi-plugin-op

Pi plugin for 1Password CLI integration with auth-aware workflow.

## Features

- **Auth-aware bash interception**: Detects when the agent tries to run `op` commands and pauses to ask the human to authorize biometric/system auth popups before proceeding.
- **Secret discovery without exposure**: Tools to list vaults, items, and fields to build correct `op://` references. Secret values are **redacted** and never exposed to the LLM.
- **Secret injection**: Save secret references by name for reuse across the session without exposing values.
- **Session persistence**: Injected secrets survive session branching and reloads.

## Security Model

**Secret values are never exposed to the LLM.**

- Discovery tools (`op_vault_list`, `op_item_list`, `op_item_get`) return metadata only.
- `op_item_get` redacts all `value` fields before the result reaches the LLM context.
- `op_inject` and `op_env` work exclusively with `op://` reference strings.
- To use a secret in a subprocess, use `op run` via the `bash` tool:
  ```bash
  export DB_PASSWORD="op://prod/db/password"
  op run -- npm start
  ```

## Tools

| Tool | Description |
|------|-------------|
| `op_vault_list` | List available vaults |
| `op_item_list` | List items in a vault |
| `op_item_get` | Get item details (fields, sections) — values redacted |
| `op_inject` | Save a secret reference for reuse |
| `op_env` | Show injected secrets as shell exports |

## Commands

| Command | Description |
|---------|-------------|
| `/op:signin` | Trigger `op signin` |
| `/op:env` | Show injected secrets |
| `/op:clear` | Clear all injected secrets |

## Installation

Install as a local pi package or add to your project:

```bash
pi install git:github.com/funkymonkeymonk/pi-plugins/packages/pi-plugin-op
```

Or load directly:

```bash
pi -e ./packages/pi-plugin-op/src/index.ts
```
