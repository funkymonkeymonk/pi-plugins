# Design of pi-plugin-op

pi-plugin-op integrates 1Password secrets with pi while keeping sensitive values out of the LLM context.

## Why keep secrets local?

Language models process conversation transcripts. If a secret value appears in the transcript, it may be retained or logged by the model provider. The plugin avoids this by never exposing the secret value to pi. Instead, it passes secret references through to the 1Password CLI, which resolves them in the local environment.

## References versus values

A secret reference like `op://vault/item/field` is safe to include in commands and tool calls. The actual value is only materialized when the 1Password CLI executes the subprocess. This distinction is similar to how environment variable names are safe to share while their values are not.

## Presence gating

1Password also acts as the system's SSH agent on this machine. When the agent refuses to sign an SSH request, it usually means the human is away from their desk and 1Password is locked or waiting for biometric authorization.

Agents must treat this as a hard stop: end the turn, tell the human that 1Password needs their attention, and wait for them to return. Do not switch protocols, create alternate credentials, or retry automatically.
