# Tools Reference

pi-plugin-yaks exposes LLM-callable tools for yak state.

## `yakList`

Returns the list of yaks.

```json
{ "repo": "." }
```

## `yakStart`

Claims a yak.

```json
{ "name": "improve coverage" }
```

## `yakDone`

Marks a yak done.

```json
{ "name": "improve coverage" }
```

## `yakSync`

Syncs with remote refs.

```json
{}
```

## Additional notes

Tools return structured JSON that agents can parse. Errors include a message field so the agent can retry or escalate to the user.

## Notes

Tool names map directly to slash commands. For example, yakStart performs the same action as /yaks start.
