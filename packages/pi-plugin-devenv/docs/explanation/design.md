# Design of pi-plugin-devenv

pi-plugin-devenv wraps the devenv CLI so agents can run tasks and manage processes from inside pi.

## Why wrap devenv?

Projects using devenv already define tasks and processes in `devenv.nix`. An agent that can call these commands can perform quality checks, start services, and inspect logs without needing shell access outside the conversation. This reduces context switching and keeps the session self-contained.

## Task versus process

Tasks run to completion and return output. Processes run continuously in the background. The plugin separates these because their lifetimes and failure modes differ. A task failure is reported once; a process failure may need log inspection over time.
