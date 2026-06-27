# Commands Reference

pi-plugin-op provides slash commands for 1Password secrets.

## `/op run`

Runs a command with secrets injected.

```bash
/op run --env-file .env -- ./script.sh
```

## `/op read <ref>`

Reads a secret reference.

```bash
/op read op://vault/item/field
```

## `/op account`

Shows the active 1Password account.

```bash
/op account
```

## Additional notes

The read command returns only enough metadata to confirm the reference is valid. It does not print the secret value in the chat.

## Notes

All commands require the 1Password CLI to be installed and authenticated.

## Security note

Secret values are resolved by the 1Password CLI in the local environment. They are never sent to the model provider or stored in the conversation transcript. Use references, not values, in all commands and tool calls.
