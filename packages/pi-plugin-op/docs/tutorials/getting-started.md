# Getting Started with pi-plugin-op

This tutorial shows how to use 1Password secrets in a pi session.

## Steps

1. Ensure you have the 1Password CLI installed and signed in:

```bash
op account list
```

2. Start pi:

```bash
pi
```

3. Run a command that references a secret:

```bash
/op run --env-file .env -- ./script.sh
```

The secret is injected into the subprocess environment. Notice that the secret value never appears in the chat transcript.

## What you learned

- `/op run` executes a command with secrets from 1Password.
- Secret values are kept out of the LLM context.

## Next steps

- Use `/op read` to fetch a specific secret for non-command use.
