# How to Use Secrets in Commands

This guide shows how to run subprocess commands that need 1Password secrets.

## Steps

1. Create an env file that references 1Password items:

```bash
# .env
API_TOKEN="op://vault/item/field"
```

2. Run the command through the plugin:

```bash
/op run --env-file .env -- ./deploy.sh
```

3. Verify the command output. The secret is resolved by the 1Password CLI locally, not by the LLM.

## When to use

Use this whenever a command needs credentials, tokens, or other sensitive values.

## See also

- [Commands Reference](../reference/commands.md)
- [Tools Reference](../reference/tools.md)

## Additional notes

If a secret reference cannot be resolved, the command fails before execution. This prevents partial runs that might leave your environment in an inconsistent state.
