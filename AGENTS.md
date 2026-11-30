# Working in Claude Auth Mode

## Scope

Claude Auth Mode lets each Claude Code thread in BB bill either the user's Claude
subscription or one of their named Anthropic API keys, chosen per thread, then
per project, then globally. BB owns providers, threads, process restarts, and
secret handling at the provider boundary. Reuse those.

Out of scope, do not build: Codex or other providers; `ANTHROPIC_AUTH_TOKEN`,
gateways, Bedrock, Vertex; usage or cost tracking; automatic fallback on rate
limits; per-model keys; Profiles integration; key rotation; editing Claude Code
settings; import or export; pruning of old
thread entries.

Key values never reach plugin KV, the browser, logs, or a CLI argument. Public
text, fixtures, tests, and screenshots use demo data only: keys `work` and
`personal`, project `demo-app`, and fake values such as `sk-ant-demo-000`.

## Architecture

The plugin is built in slices; this is the planned layout.

- Browser entry: `app.tsx` (settings page and composer pill). Server entry:
  `src/server.ts`. Pure shared modules live in `src/*.ts`: `src/state.ts`
  (types, versioned parse, pure operations such as add, rename, and delete key,
  set level), `src/resolve.ts` (thread, then project, then global), and
  `src/contract.ts` (RPC schemas). Server-only modules are named
  `src/server-*.ts`. `biome.json` enforces the boundaries.
- Decisions are pure functions with unit tests. The server only gathers facts
  from BB and applies the verdict.
- `src/contract.ts` holds the RPC schemas. The app imports its types only, so
  zod stays out of the browser bundle (`scripts/check-app-bundle.mjs`).
- State is one versioned KV row in plugin storage (`bb.storage.kv`). Changing a
  stored shape needs a parse that accepts the old one.
- The env contribution (`bb.providers.experimental_contributeEnv`) only ever
  sets `ANTHROPIC_API_KEY`. Stored key files live under the plugin data
  directory with mode 0600; command keys are cached in memory only.
- Every hook and UI surface used is `experimental_`. Keep `engines.bb`
  open-ended (`>=` the oldest tested BB) and the SDK pinned exactly. The daily
  BB compat run against the latest stable BB reports a release that breaks the
  plugin; fix forward.
- The display name is Claude Auth Mode. The npm package is
  `bb-plugin-claude-auth-mode`. The marketplace ID and the runtime ID are
  `claude-auth-mode` (the crawler and BB strip the `bb-plugin-` prefix). BB stores plugin data by ID; an identity change needs an
  explicit data transfer.

## Checks and changes

- Keep changes focused. Commit verified slices on a task branch. Follow the PR
  template; do not merge without the user's request. No AI authors or
  attribution trailers.
- Run `npm ci` in a fresh checkout to install the hooks. Run `npm run check`
  before and after source changes: lint, formatting, Knip, types, unit tests,
  script tests, build, and the bundle check.
- Remove unused imports and exports; do not add Knip exceptions for dead code.
  Production files and scripts stay within 500 lines, tests within 1,000.
- Prove a regression test fails before its fix.
- Run anything that starts BB only through the isolated scratch launcher, never
  against the live host. See [docs/development.md](docs/development.md).
  Public captures use disposable threads and are labeled in
  `docs/screenshots/README.md`.
- Keep machine configuration, credentials, private notes, real key names, and
  live conversation screenshots out of this public repository.

## Tag-based releases

- A package version is manifest metadata, not proof of publication. Keep
  unreleased work on the planned stable X.Y.Z version and tie the README
  release badge to GitHub Releases. Only stable vX.Y.Z tags are supported.
- Prepare a release on a branch: `npm version X.Y.Z --no-git-tag-version`, put
  the shipped notes under a nonempty `## [X.Y.Z]` section in `CHANGELOG.md`,
  and review through a PR. Verify both lockfile version fields match.
- Release preparation also sets the README "Install from GitHub" command to the
  new version's range, `@semver:^X.Y.Z`. Never write an exact `@vX.Y.Z` tag there:
  BB pins exact tags, so only removing the plugin (and its settings) can change them.
- Only after the release preparation is merged and publication is authorized,
  tag that commit with `git tag -a vX.Y.Z -m 'Release vX.Y.Z'` and push the tag.
- `.github/workflows/release.yml` accepts stable `vX.Y.Z` tags included in
  `main`, checks the manifest versions and the plugin, then uses the pinned
  `ysskrishna/changelog-release-action` to publish the matching changelog
  notes. No tag is created by CI and no release by a normal push or PR.
- Release automation does not submit marketplace entries. Follow
  `docs/marketplace.md`. Never retag an existing release to repair it.
