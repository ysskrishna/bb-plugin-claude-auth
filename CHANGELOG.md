# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0]

### Added

- Choose Subscription or a key from the composer pill before the first message of a new thread; the first turn already uses it.

### Fixed

- The composer pill no longer shows a doubled border after it is clicked.

### Changed

- Update the plugin SDK to 0.6.205.

## [0.1.0]

### Added

- Named Anthropic API keys for Claude Code, from a command that runs on the BB server or pasted once and stored write-only.
- Per-thread, per-project, and global choice between Subscription and a named key.
- A local proxy that adds the real key, so threads only receive a proxy URL and token.
- A settings page for keys and defaults, with a warning when `apiKeyHelper` is set.
- A composer pill that shows and sets the thread's choice.
- `bb claude-auth-mode status` and `bb claude-auth-mode use` commands.
