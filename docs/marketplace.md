# BB Community listing

The public registry is [get-bb/marketplace](https://github.com/get-bb/marketplace#submit-a-plugin).
A reviewed pull request adds the plugin to BB Community. Claude Auth is not yet
released or listed.

## Listing steps

1. Merge and verify the plugin PR.
2. Publish a stable version using [tag-based releases](../AGENTS.md#tag-based-releases).
3. Verify a fresh install from that exact public tag on a compatible BB version.
   Recheck current marketplace requirements and SDK/host dependency placement.
4. Add or update `entries/bb-plugin-claude-auth.json` in a fork of `get-bb/marketplace`
   when the source, name, or branding changes. The planned entry is shown below.
5. Copy `PLUGIN_OVERVIEW.md` to `overview/bb-plugin-claude-auth.md`. It must be plain
   supported Markdown, under 4,000 characters, with absolute HTTPS links.
6. Copy `docs/screenshots/marketplace-overview.png` to
   `screenshots/bb-plugin-claude-auth/overview.png`. Current community rules require
   PNG/JPEG/WebP images at least 1,200 px wide and no larger than 2 MiB; up to six.
7. In the registry checkout run `npm ci`, `npm run build`, `npm test`,
   `npm run gate:v1`, and `npm run check`. The last check validates the remote source.
8. Open a registry PR for the changes and address maintainer review. Verify
   updates on the live listing after the PR is merged.

A `range` source discovers stable version tags, so later compatible releases do
not require editing the registry entry. Source, name, and branding changes do.

## Registry entry

The package, runtime, and marketplace share the `bb-plugin-claude-auth` identity (BB runs it as `claude-auth`).
The `^0.1.0` range permits later 0.1.x releases; bump it in a registry PR when
moving to 0.2.0. The category `agents-and-providers` ("Add, choose, configure, route, or coordinate
who runs a thread") is from the registry's `marketplace.base.json`; confirm it
still exists before submitting.

```json
{
  "id": "bb-plugin-claude-auth",
  "displayName": "Claude Auth",
  "description": "Choose subscription or a named API key per project and per thread for Claude Code.",
  "icon": "KeyRound",
  "tags": ["claude-code", "anthropic", "api-key", "subscription", "auth", "billing"],
  "author": {
    "name": "Y. Siva Sai Krishna",
    "github": "ysskrishna",
    "url": "https://ysskrishna.space"
  },
  "category": "agents-and-providers",
  "overview": "./overview/bb-plugin-claude-auth.md",
  "screenshots": ["./screenshots/bb-plugin-claude-auth/overview.png"],
  "source": {
    "git": {
      "url": "https://github.com/ysskrishna/bb-plugin-claude-auth.git",
      "range": "^0.1.0"
    }
  }
}
```
