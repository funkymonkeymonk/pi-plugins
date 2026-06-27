# Design of pi-plugin-sessions

pi-plugin-sessions maps pi conversations to VCS checkpoints so you can return to any prior state.

## Why checkpoints?

Conversations are linear, but development is not. A conversation may explore an idea, abandon it, and later want to revisit it. Checkpoints give that conversation a way to remember and restore earlier VCS states. They are like bookmarks in a long-running interactive session.

## Relationship to yaks

Where yaks track tasks across agents, checkpoints track context within a single conversation. A session might have multiple checkpoints, but usually only one active yak at a time.

## Additional notes

Compared to a manual git stash, checkpoints preserve session metadata and can be named and tagged for later discovery.
