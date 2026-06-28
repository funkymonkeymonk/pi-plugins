---
"pi-plugin-devenv": minor
---

Expose devenv command output as temporary log files

All devenv helpers now return a structured `DevenvResult` with `exitCode`, `stdout`, `stderr`, and an `outputFilePath`. Tool results surface the exit code and a stderr preview on failure, and every invocation writes combined stdout/stderr to a temp file that agents can read on demand via the built-in `read` tool. This makes failed tasks (and any other devenv command) fully inspectable without losing output.
