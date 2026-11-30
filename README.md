# @plasius/game-audio

## Playback Policy

`createGameAudioPolicy({ flags, maximumVoices })` admits commands without browser APIs.
Pass fresh stored rollout decisions with `setFlags`; missing flags fail closed.
`plan(command, nowEpochMs)` reserves a voice on `ready`. Release it on completion,
load failure, stop, or cancellation. A `deferred` dialogue decision can be retried
by the host after the current utterance ends. The host owns a bounded queue.
`replace` returns the speech command IDs to cancel before playback.

Commands accept loop/offset/fade, transition IDs, cooldown, spatial gain/filter/pan,
and caption/visual/haptic fallbacks. Transition IDs make active music updates
idempotent. Stop/pause/resume transport remains adapter-owned. Speech metadata
accepts `@plasius/ai-speech` playable references, speaker/voice/language IDs and
subtitle cue references without provider credentials or synthesis requests.
`snapshot()`, `setVolume()` and `setMuted()` provide portable mixer policy.
`createAudioTelemetry()` selects only command ID, asset ID, category and status;
do not put private content into identifiers.

[![npm version](https://img.shields.io/npm/v/@plasius/game-audio.svg)](https://www.npmjs.com/package/@plasius/game-audio)
[![Build Status](https://img.shields.io/github/actions/workflow/status/Plasius-LTD/game-audio/ci.yml?branch=main&label=build&style=flat)](https://github.com/Plasius-LTD/game-audio/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/codecov/c/github/Plasius-LTD/game-audio)](https://codecov.io/gh/Plasius-LTD/game-audio)
[![License](https://img.shields.io/github/license/Plasius-LTD/game-audio)](./LICENSE)
[![Code of Conduct](https://img.shields.io/badge/code%20of%20conduct-yes-blue.svg)](./CODE_OF_CONDUCT.md)
[![Security Policy](https://img.shields.io/badge/security%20policy-yes-orange.svg)](./SECURITY.md)
[![Changelog](https://img.shields.io/badge/changelog-md-blue.svg)](./CHANGELOG.md)

Engine-agnostic in-game audio contracts for Plasius runtime packages.

Apache-2.0. ESM + CJS builds. TypeScript types included.

## Installation

```bash
npm install @plasius/game-audio
```

## Scope

This repository is part of the Plasius in-game audio package suite.

It owns:

- typed audio commands for TTS, dialogue, diegetic SFX, music, ambience, and System/UI sounds
- stable bus and category taxonomy
- engine-agnostic asset references and playback policy contracts
- privacy-safe telemetry and rollout flag constants

It does not own game-world authority, speech provider credentials, raw TTS generation, or product-specific feature-flag evaluation.

## Feature Flag

- `game.audio.foundation.enabled`

## Usage

```ts
import {
  packageDescriptor,
  GAME_AUDIO_PACKAGE,
  GAME_AUDIO_FEATURE_FLAG_ID,
} from "@plasius/game-audio";

console.log(packageDescriptor.packageName === GAME_AUDIO_PACKAGE);
console.log(packageDescriptor.featureFlagId === GAME_AUDIO_FEATURE_FLAG_ID);
```

## Development

```bash
npm install
npm run build
npm test
npm run test:coverage
npm run pack:check
```

## Governance

- Architecture decisions: [docs/adrs](./docs/adrs)
- Security policy: [SECURITY.md](./SECURITY.md)
- Code of conduct: [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)
- CLA and legal docs: [legal](./legal)

## License

Apache-2.0
<!-- BEGIN PLASIUS RELEASE INTEGRITY -->
## Release integrity

Production package publication runs only from `.github/workflows/cd.yml` on
protected `main`. The job verifies that the prepared commit is still the
current main commit and has an exact successful `ci.yml` push result before it
mutates release state. Public package CI runs on GitHub-hosted capacity so it
cannot execute on company-managed runners. npm publication runs on
GitHub-hosted Node.js 24 with
npm 11.5.1 or newer, uses the protected `production` environment and
short-lived npm OIDC with provenance, and has no long-lived npm write-token
fallback. Rollback disables CD; it never rewrites published package history.
<!-- END PLASIUS RELEASE INTEGRITY -->
