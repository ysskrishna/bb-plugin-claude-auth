# Claude Auth

[![CI](https://github.com/ysskrishna/bb-plugin-claude-auth/actions/workflows/ci.yml/badge.svg)](https://github.com/ysskrishna/bb-plugin-claude-auth/actions/workflows/ci.yml)
[![GitHub release](https://img.shields.io/github/v/release/ysskrishna/bb-plugin-claude-auth?label=release)](https://github.com/ysskrishna/bb-plugin-claude-auth/releases)
[![BB Marketplace](https://img.shields.io/badge/BB-Marketplace-181717)](https://getbb.app/marketplace/bb-plugin-claude-auth)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)
[![Author site](https://img.shields.io/badge/author-ysskrishna.space-informational)](https://ysskrishna.space)

A [BB](https://getbb.app) plugin that lets each Claude Code thread bill either your Claude subscription or one of your named Anthropic API keys, chosen per thread, then per project, then globally.

**Status: not yet released.** This repository is currently a scaffold; the features below describe the planned first release.

## Features

| Feature | What it does |
| --- | --- |
| **Named API keys** | Add keys by name, from a command that prints the key or pasted once and stored write-only on the BB server. Key values never reach the browser, logs, or plugin storage. |
| **Per thread, project, global** | A thread uses its own choice, else its project's, else the global default. Subscription is the default. |
| **Composer pill** | Shows whether the thread bills your subscription or a named key, and where the choice comes from. Its menu sets the choice for the thread. |
| **Settings page** | Manage keys, the global default, and per-project defaults. |
| **CLI** | `bb claude-auth status` and `bb claude-auth use` read and change the choice. Keys are managed only in the settings page. |

The plugin sets only `ANTHROPIC_API_KEY`. A change applies from the thread's next turn. If Claude Code's `apiKeyHelper` setting is in use, the plugin warns that Subscription cannot win while it is set. Codex and other providers, gateways, Bedrock, Vertex, and cost tracking are not supported.

## Installation

Not yet released; the commands below work once the first release is published. Requires **BB 0.50.1 or later**. The release badge above reflects published GitHub Releases.

Install from [BB Marketplace](https://getbb.app/marketplace/bb-plugin-claude-auth):

```sh
bb plugin install bb-plugin-claude-auth
```

<details>
<summary><b>Install a specific release from GitHub</b></summary>

Install the stable release from [Releases](https://github.com/ysskrishna/bb-plugin-claude-auth/releases).

```sh
bb plugin install git:github.com/ysskrishna/bb-plugin-claude-auth@v0.1.0
```

</details>

BB shows the source for confirmation before installing it. The package ID is `bb-plugin-claude-auth`; BB runs it as `claude-auth`. Turn the plugin off or on with the switch on its page, **Settings > Claude Auth**.

<details>
<summary><b>Track development</b></summary>

```sh
bb plugin install git:github.com/ysskrishna/bb-plugin-claude-auth@main
```

</details>

## Development

<details>
<summary><b>Build and check</b></summary>

```sh
git clone https://github.com/ysskrishna/bb-plugin-claude-auth.git
cd bb-plugin-claude-auth
npm ci
npm run check
```

The [development guide](docs/development.md) covers the isolated scratch BB and the smoke test. Tag-based releases follow [AGENTS.md](AGENTS.md#tag-based-releases).

</details>

## Project links

- [Releases](https://github.com/ysskrishna/bb-plugin-claude-auth/releases) and [issues](https://github.com/ysskrishna/bb-plugin-claude-auth/issues)
- [Security policy](SECURITY.md)
- [BB Marketplace](https://getbb.app/marketplace/bb-plugin-claude-auth) and [listing maintenance](docs/marketplace.md)

## Built and maintained by

Claude Auth is built and maintained by:

| | Name | GitHub | Role |
| --- | --- | --- | --- |
| <img src="https://github.com/ysskrishna.png?size=120" width="60" height="60" alt="Y. Siva Sai Krishna"> | **Y. Siva Sai Krishna** | [@ysskrishna](https://github.com/ysskrishna) | Creator |

## Changelog

See [CHANGELOG](CHANGELOG.md) for release history and unreleased changes.

## Support

If you find this project helpful:

- ⭐ Star the repository
- 🐛 [Report issues](https://github.com/ysskrishna/bb-plugin-claude-auth/issues)
- 🔀 Submit pull requests
- 💝 [Sponsor on GitHub](https://github.com/sponsors/ysskrishna)

## License

MIT © [Y. Siva Sai Krishna](https://github.com/ysskrishna) - see [LICENSE](LICENSE) for details.

---

<p align="left">
  <a href="https://github.com/ysskrishna">Author's GitHub</a> •
  <a href="https://linkedin.com/in/ysskrishna">Author's LinkedIn</a> •
  <a href="https://ysskrishna.space">Author's site</a> •
  <a href="https://github.com/ysskrishna/bb-plugin-claude-auth/releases">Releases</a> •
  <a href="https://github.com/ysskrishna/bb-plugin-claude-auth/issues">Report Issues</a>
</p>
