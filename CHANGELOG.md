# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning follows [SemVer](https://semver.org/).

## [Unreleased]

### Added
- External `config.json`, read at runtime so the compiled binary stays portable.
- Biome lint/format, `bun:test` scaffold, GitHub Actions CI, and a tag-triggered release workflow.

### Fixed
- Operator precedence bug in `parser.ts` date extraction (`??` mixed with `||`).
