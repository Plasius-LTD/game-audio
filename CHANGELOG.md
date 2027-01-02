# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.4.0] - 2027-01-02

- **Added**
  - Map committed consecutive ground support samples into bounded material-sensitive footstep receipts, with seeded original non-musical PCM transients (#55).

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.3.4] - 2026-12-27

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - Preserve active voice reservations when command IDs leave the 512-entry
    retry history. Retries can no longer replace a live reservation (#52).

- **Security**
  - (placeholder)

## [0.3.3] - 2026-12-13

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-12-13).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.3.2] - 2026-12-06

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-12-06).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.3.1] - 2026-12-01

- Apply the music rollout flag to regional ambience as well as score playback
  (Story Plasius-LTD/plasius-ltd-site#896, Task #3).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.3.0] - 2026-12-01

- **Added**
  - Portable mixer transport/bus/snapshot commands, atomic idempotent preference reduction, authored music layers, per-bus priority admission and shared ducking/reduced-intensity contracts (#41).
  - Opt-in whitelisted speech telemetry metadata, bounded reason codes and identifier/enum redaction without raw speech, URLs or positions (#42).
  - Typed System cue classes with conservative priority/gain/cooldown defaults and mandatory non-audio fallback metadata (#3).
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.2.0] - 2026-11-30

### Added
- Portable playback admission policy with remote flags, mixer snapshots, bounded voices, deadlines, duplicate/cooldown suppression, speech interruption, spatial parameters and privacy-safe telemetry for tasks #1, #2 and #3.

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.12] - 2026-11-29

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-11-29).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.11] - 2026-11-22

- Refresh supported npm dependency and security tooling baselines; preserve runtime API contracts (weekly maintenance, 2026-11-22).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.10] - 2026-10-25

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-25).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.9] - 2026-10-18

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-18).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.8] - 2026-10-11

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-11).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.7] - 2026-10-04

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-10-04).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.6] - 2026-09-27

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-09-27).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.5] - 2026-09-20

- Refresh npm dependency lockfile to current supported stable versions (weekly maintenance, 2026-09-20).

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.4] - 2026-09-13

### Changed
- Refresh compatible npm dependencies from the registry for the weekly dependency maintenance wave.


- **Added**
  - (placeholder)

- **Changed**
  - Restored exact-main npm publication on a GitHub-hosted runner through
    short-lived OIDC, with an enforced Node/npm runtime and no long-lived
    write-token fallback.
  - Moved public package CI to GitHub-hosted capacity so internal and external
    branches cannot queue on or execute against company-managed runners.
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - Pinned patched transitive npm dependencies to clear the current audit baseline.
  - (placeholder)

## [0.1.3] - 2026-06-22

- **Added**
  - (placeholder)

- **Changed**
  - (placeholder)

- **Fixed**
  - (placeholder)

- **Security**
  - (placeholder)

## [0.1.2] - 2026-06-21

### Added

- Initial @plasius/game-audio package scaffold from the Plasius package template.
- Package boundary ADR and baseline validation scripts.
- Feature flag contract for `game.audio.foundation.enabled`.


[0.1.2]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.2
[0.1.3]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.3
[0.1.4]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.4
[0.1.5]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.5
[0.1.6]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.6
[0.1.7]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.7
[0.1.8]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.8
[0.1.9]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.9
[0.1.10]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.10
[0.1.11]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.11
[0.1.12]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.1.12
[0.2.0]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.2.0
[0.3.0]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.3.0
[0.3.1]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.3.1
[0.3.2]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.3.2
[0.3.3]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.3.3
[0.3.4]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.3.4
[0.4.0]: https://github.com/Plasius-LTD/game-audio/releases/tag/v0.4.0
