# Claude Auth Mode

[![CI](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/actions/workflows/ci.yml/badge.svg)](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/actions/workflows/ci.yml)
[![GitHub release](https://img.shields.io/github/v/release/ysskrishna/bb-plugin-claude-auth-mode?label=release)](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/releases)
[![BB Marketplace](https://img.shields.io/badge/BB-Marketplace-181717)](https://getbb.app/marketplace/claude-auth-mode)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)
[![Author site](https://img.shields.io/badge/author-ysskrishna.space-informational)](https://ysskrishna.space)

A [BB](https://getbb.app) plugin that lets each Claude Code thread bill either your Claude subscription or one of your named Anthropic API keys, chosen per thread, then per project, then globally.

![Claude Auth Mode settings with two demo keys, light theme](docs/screenshots/settings-light.png)

![Claude Auth Mode settings with two demo keys, dark theme](docs/screenshots/settings-dark.png)

## Features

| Feature | What it does |
| --- | --- |
| **Named API keys** | Add keys by name. A key comes from a command that prints it (runs on the BB server) or is pasted once and stored write-only on the BB server. Key values never reach the browser, logs, or plugin storage. |
| **Per thread, project, global** | A thread uses its own choice, else its project's, else the global default. Subscription is the default. |
| **Composer pill** | Shows whether the thread bills your subscription or a named key, and where the choice comes from. Its menu sets the choice for the thread, or in a new-thread draft for its first message. |
| **Settings page** | Manage keys, the global default, and per-project defaults. Warns when `apiKeyHelper` is set in `~/.claude/settings.json`. |
| **CLI** | `bb claude-auth-mode status` and `bb claude-auth-mode use` read and change the choice. Keys are managed only in the settings page. |

## How it works

A thread on a named key gets a local proxy URL and a proxy token, never the real key. The proxy on the BB server adds the real key and forwards the request to `api.anthropic.com`.

- **Key sources.** A command runs on the BB server with a 10 second timeout, and its output is cached for 5 minutes in memory. A pasted key is written once to a file (mode 0600) in the plugin's data directory.
- **Failures.** If a key fails (command error, timeout, empty output, missing file), the request fails with an error that names the key. There is no fallback to Subscription.
- **Timing.** A change applies from the thread's next turn.
- **Proxy token.** BB records plugin environment values, so the token appears in the thread timeline. It only works against this BB server's proxy and stops working when the key is deleted.

## Limits

- Not compatible with BB's Account Pooler routing for Claude Code: use one or the other.
- `apiKeyHelper` in `~/.claude/settings.json` overrides Subscription. The settings page warns; the plugin never edits Claude Code settings.
- Not supported: Codex and other providers, `ANTHROPIC_AUTH_TOKEN`, gateways, Bedrock, Vertex, cost tracking, and automatic fallback on rate limits.

## Installation

Requires **BB 0.50.1 or later**. The release badge above reflects published GitHub Releases.

Install from [BB Marketplace](https://getbb.app/marketplace/claude-auth-mode):

```sh
bb plugin install claude-auth-mode
```

<details>
<summary><b>Install from GitHub</b></summary>

Install the stable release from [Releases](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/releases). Installing with a version range lets `bb plugin update` take new releases and keeps your settings. An exact tag such as `@vX.Y.Z` is pinned and can only be changed by removing the plugin, which deletes its settings.

```sh
bb plugin install 'git:github.com/ysskrishna/bb-plugin-claude-auth-mode@semver:^0.2.0'
```

</details>

BB shows the source for confirmation before installing it. The npm package is `bb-plugin-claude-auth-mode`; the marketplace ID and runtime ID are `claude-auth-mode`. Turn the plugin off or on with the switch on its page, **Settings > Claude Auth Mode**.

<details>
<summary><b>Track development</b></summary>

```sh
bb plugin install git:github.com/ysskrishna/bb-plugin-claude-auth-mode@main
```

</details>

## Development

<details>
<summary><b>Build and check</b></summary>

```sh
git clone https://github.com/ysskrishna/bb-plugin-claude-auth-mode.git
cd bb-plugin-claude-auth-mode
npm ci
npm run check
```

The [development guide](docs/development.md) covers the isolated scratch BB and the smoke test. Tag-based releases follow [AGENTS.md](AGENTS.md#tag-based-releases).

</details>

## Project links

- [Releases](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/releases) and [issues](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/issues)
- [Security policy](SECURITY.md)
- [BB Marketplace](https://getbb.app/marketplace/claude-auth-mode) and [listing maintenance](docs/marketplace.md)

## Built and maintained by

Claude Auth Mode is built and maintained by:

| | Name | GitHub | Role |
| --- | --- | --- | --- |
| <img src="https://github.com/ysskrishna.png?size=120" width="60" height="60" alt="Y. Siva Sai Krishna"> | **Y. Siva Sai Krishna** | [@ysskrishna](https://github.com/ysskrishna) | Creator |

## Changelog

See [CHANGELOG](CHANGELOG.md) for release history and unreleased changes.

## Support

If you find this project helpful:

- ⭐ Star the repository
- 🐛 [Report issues](https://github.com/ysskrishna/bb-plugin-claude-auth-mode/issues)
- 🔀 Submit pull requests
- 💝 [Sponsor on GitHub](https://github.com/sponsors/ysskrishna)

## License

MIT © [Y. Siva Sai Krishna](https://github.com/ysskrishna) - see [LICENSE](LICENSE) for details.

---

<p align="left">
  <a href="https://github.com/ysskrishna">Author's GitHub</a> •
  <a href="https://linkedin.com/in/ysskrishna">Author's LinkedIn</a> •
  <a href="https://ysskrishna.space">Author's site</a> •
  <a href="https://github.com/ysskrishna/bb-plugin-claude-auth-mode/releases">Releases</a> •
  <a href="https://github.com/ysskrishna/bb-plugin-claude-auth-mode/issues">Report Issues</a>
</p>
