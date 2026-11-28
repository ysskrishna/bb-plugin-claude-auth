# Security policy

## Supported versions

Security fixes target the latest published stable release and `main`. Older
releases and unmerged branches are not maintained separately.

## Report a vulnerability

Use [GitHub's private vulnerability reporting](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/security/advisories/new).
Include the affected version or commit, reproduction steps, and likely impact.
Do not post credentials, API keys, private conversations, or exploit details in public issues.

The maintainer will review the report and coordinate a fix and disclosure. There
is no guaranteed response time or bug bounty program.

## Plugin access

Claude Auth Mode is planned to let you pick the Anthropic API key a Claude Code
thread uses. It will store key names, key sources, and your choices in BB plugin
storage. A pasted key is written to a file readable only by the BB server user,
and a key command runs on the BB server. Key values are not stored in plugin
storage, sent to the browser, logged, or accepted as command-line arguments. It
makes no network requests of its own. This describes the intended behavior of
the planned release; the current scaffold does none of this yet.
