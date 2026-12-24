# Changelog

All notable changes to `@fjell/client-api` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [5.1.0] — 2026-12-24

### Fixed
- Put an explicit create key under `body.key` for both standard and replay requests. Preserve ordinary body fields and derive the parent path from a composite key.
- Send each ordinary create or wrapper POST once. Report uncertain outcomes for reconciliation without automatically replaying a write. Reject a malformed success or conflicting replay response as an unknown outcome.

### Added
- Configure safe read retries and write retries separately. Enable create replay only through an explicit transport backed by server idempotency.
- Define a contained item's ordered keys and URL aliases once for strict routing and typed cache coordinates.

## Earlier changes

### Changed
- Bump vitest to 4.1.x; drop unused `@vitest/coverage-istanbul`
- Add coverage thresholds (lines/functions/statements 90, branches 80)
- Bump undici within 7.x and eslint/typescript-eslint within current majors

### Added
- CHANGELOG.md and explicit `package.json` `files` whitelist
