# Tools Reference

pi-plugin-op exposes LLM-callable tools for secret handling.

## `opRun`

Runs a command with secrets.

```json
{ "command": "./deploy.sh", "envFile": ".env" }
```

## `opRead`

Reads a secret reference.

```json
{ "reference": "op://vault/item/field" }
```

## `opAccount`

Returns account information.

```json
{}
```

The `opRun` tool keeps secret values out of the model context by delegating resolution to the local 1Password CLI.

## Additional notes

When using opRun, the agent should construct the env file or inline references without ever knowing the secret values.

## Notes

Secret references follow the op://vault/item/field format. Agents should validate the reference format before calling opRead.
