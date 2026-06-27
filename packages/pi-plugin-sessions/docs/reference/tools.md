# Tools Reference

pi-plugin-sessions exposes LLM-callable tools for VCS state management.

## `checkpointCreate`

Creates a checkpoint.

```json
{ "name": "before refactor" }
```

## `checkpointList`

Returns checkpoints.

```json
{}
```

## `checkpointRestore`

Restores from a checkpoint.

```json
{ "name": "before refactor" }
```

## `checkpointFork`

Forks a workspace from a checkpoint.

```json
{ "name": "before refactor", "workspace": "refactor-wip" }
```

## Additional notes

Tools accept optional metadata such as tags and descriptions. Use tags to group checkpoints by feature or experiment.

## Notes

Return values include a success flag and a message. Agents should check the success flag before acting on the result.
