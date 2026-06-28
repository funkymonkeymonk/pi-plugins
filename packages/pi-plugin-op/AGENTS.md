# Agent Guidance for pi-plugin-op

This plugin integrates 1Password with pi. 1Password is both a secret store and, often, the system's SSH agent. That means authentication flows can be gated by the human's presence.

## When the 1Password SSH agent refuses to sign

If you see an error like:

```
sign_and_send_pubkey: signing failed for ED25519 "..." from agent: communication with agent failed
git@github.com: Permission denied (publickey).
```

or any SSH failure that mentions the 1Password agent, **do not switch to HTTPS or otherwise bypass the gate**. This failure usually means the human is away from their desk and 1Password is locked or waiting for biometric authorization.

### What to do

1. **End the turn.** Any failure of 1Password to authenticate — SSH signing, biometric unlock, or `op` CLI authorization — means the human is not currently available to approve the operation.
2. Tell the human that 1Password needs their attention and that you are stopping until they return.
3. Do not retry or continue until the human explicitly confirms they are back and have unlocked 1Password.

### What not to do

- Do not change the remote URL from SSH to HTTPS.
- Do not create or use alternate credentials.
- Do not retry, auto-continue, or switch to a non-1Password flow.
- Do not treat the failure as a transient error that can be worked around.

## Secret handling rules

- Only ever pass `op://` references, never secret values.
- Use `op run` or the plugin's `op_inject`/`op_env` tools to inject secrets into subprocesses.
- Discovery tools (`op_vault_list`, `op_item_list`, `op_item_get`) return metadata only; values are redacted.

## Testing and verification

- Run `npm run lint`, `npm run typecheck`, and `npm test` inside `packages/pi-plugin-op/` after changes.
- Keep the security model intact: secret values must never appear in the LLM context or conversation transcript.
