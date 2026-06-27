# Design of pi-plugin-yaks

pi-plugin-yaks wraps the `yx` yak tracker so pi agents can coordinate work without leaving the conversation.

## Why yaks?

Yaks provide a lightweight shared task model. In a multi-agent setup, two agents might otherwise start the same work. Yak claims prevent this. The state is stored in git refs, so any agent that can fetch can see the current claims.

## Command versus tool

Slash commands are optimized for humans in a chat interface. Tools are optimized for LLM agents that can call functions directly. Both manipulate the same underlying state, so a yak started by a tool appears in the list returned by a command.
