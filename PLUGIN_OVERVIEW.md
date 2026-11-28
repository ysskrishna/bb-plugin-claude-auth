Choose subscription or a named API key per project and per thread for Claude
Code.

## What you get

- **Named API keys**: add keys by name, from a command that prints the key or
  pasted once and stored write-only on the BB server.
- **Per-thread, project, and global choice**: a thread uses its own choice, else
  its project's, else the global default. Subscription is the default.
- **A pill in the composer** that shows whether the thread bills your
  subscription or a named key, and where that choice comes from.
- A settings page for keys and defaults, and a `bb claude-auth` command to read
  and change the choice.

## How it works

The plugin sets only `ANTHROPIC_API_KEY` for Claude Code threads that use a key.
Key values never reach the browser, logs, or plugin storage. A change applies
from the thread's next turn. If Claude Code's `apiKeyHelper` setting is in use,
the plugin warns that Subscription cannot win while it is set.

## Requirements

BB 0.50.1 or later. The package ID is `bb-plugin-claude-auth`; BB runs it as `claude-auth`. Not yet released;
for installation and release status, see the
[project README](https://github.com/ysskrishna/bb-plugin-claude-auth#readme).
