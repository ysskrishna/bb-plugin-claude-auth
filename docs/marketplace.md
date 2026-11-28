# BB Community listing

The public registry is [get-bb/marketplace](https://github.com/get-bb/marketplace#publish-a-plugin).
Claude Auth Mode is listed in two ways: the crawler self-publishes it, and an entry
pull request keeps it in the live catalog meanwhile.

## How the listing works

- The crawler lists a repository that has the `bb-plugin` topic and a stable `vX.Y.Z`
  release tag. It reads the listing from the newest release: `package.json`
  (`bb`, `bbMarketplace`, `keywords`), `PLUGIN_OVERVIEW.md`, and the screenshots.
- The live catalog still serves the legacy `entries/` files. The registry's publish
  workflow runs in shadow mode, so a self-published listing appears there only
  after live mode is enabled. So we also open an entry PR, as other plugins did.
- The entry `id` is `claude-auth-mode`, the package name without `bb-plugin-`, which is
  what the crawler computes. The self-published listing later replaces the entry
  because the id and the source match.

## Listing steps

1. Merge the release preparation and publish the stable version using
   [tag-based releases](../AGENTS.md#tag-based-releases). Keep the repository topic `bb-plugin`.
2. Run `npx --no-install bb plugin publish --check` and fix what it flags.
   Without a tag it reports only `no-release-tag`.
3. Verify a fresh install from the public tag on a compatible BB version.
4. In a fork of `get-bb/marketplace` add:
   - `entries/claude-auth-mode.json` (below)
   - `overview/claude-auth-mode.md`, a copy of `PLUGIN_OVERVIEW.md` (plain Markdown,
     under 4,000 characters, absolute HTTPS links)
   - `screenshots/claude-auth-mode/overview.png`, a copy of
     `docs/screenshots/marketplace-overview.png` (PNG/JPEG/WebP, at least 1,200 px
     wide, at most 2 MiB, up to six)
5. In the registry checkout run `npm ci`, `npm run build`, `npm test`,
   `npm run gate:v1`, and `npm run check`. The last check validates the remote source.
6. Open the registry PR. Say that the crawler lists the release and that the live
   catalog still serves legacy entries, and link the release source. Address review.
7. Check the plugin's verdict in the registry's
   [report.json](https://getbb.app/marketplace/v1/index/v1/report.json) after the next crawl.

Later compatible releases need no registry edit: the `^0.1.0` range follows 0.1.x
tags and the crawler reads each new release. Bump the range for 0.2.0.

## Registry entry

The category `agents-and-providers` is from the registry's `marketplace.base.json`;
confirm it still exists before submitting.

```json
{
  "id": "claude-auth-mode",
  "displayName": "Claude Auth Mode",
  "description": "Choose subscription or a named API key per project and per thread for Claude Code.",
  "icon": "KeyRound",
  "tags": ["claude-code", "anthropic", "api-key", "subscription", "auth", "billing"],
  "author": {
    "name": "Y. Siva Sai Krishna",
    "github": "ysskrishna",
    "url": "https://ysskrishna.space"
  },
  "category": "agents-and-providers",
  "overview": "./overview/claude-auth-mode.md",
  "screenshots": ["./screenshots/claude-auth-mode/overview.png"],
  "source": {
    "git": {
      "url": "https://github.com/ysskrishna/bb-plugin-claude-auth-mode.git",
      "range": "^0.1.0"
    }
  }
}
```
