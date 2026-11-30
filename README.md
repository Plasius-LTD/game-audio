# @plasius/game-audio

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

## Playback and world emitters

Commands remain portable data. The browser adapter owns decoding, scheduling and
the audio graph; the spatial adapter queries the same collision world as the
renderer. Speech uses the existing `tts` or `dialogue` category. Music, ambient
loops, local effects and interface sounds retain their existing categories and
default buses.

```ts
import {
  getDefaultGameAudioBus,
  getGameAudioPriorityRank,
  isGameAudioCommand,
  type PlayGameAudioCommand,
} from "@plasius/game-audio";

const greeting: PlayGameAudioCommand = {
  type: "play",
  commandId: "blacksmith-greeting-1",
  category: "dialogue",
  priority: "important",
  issuedAtEpochMs: Date.now(),
  asset: {
    assetId: "blacksmith-greeting",
    kind: "buffer",
    uri: "/audio/blacksmith-greeting.ogg",
    mimeType: "audio/ogg",
    channels: 1,
    sampleRateHz: 48_000,
  },
  caption: "The blacksmith calls from behind the door.",
  playback: { volume: 0.8, fadeInSeconds: 0.02, reverbSend: 0.2 },
  spatial: {
    emitterId: "blacksmith",
    position: [12, 1.7, -4],
    orientation: [0, 0, -1],
    refDistanceMeters: 1,
    maxDistanceMeters: 80,
    occlusion: true,
  },
};

if (isGameAudioCommand(greeting)) {
  const bus = greeting.bus ?? getDefaultGameAudioBus(greeting.category);
  const priority = getGameAudioPriorityRank(greeting.priority);
  // Forward the command to the selected runtime with its bus and admission policy.
}
```

All new properties are optional. Existing play and stop commands remain valid.
Omit `spatial` for music beds, interface sounds and non-diegetic narration; provide
it for sounds emitted from the game world. `GameAudioVector3` is a readonly
`[x, y, z]` tuple, right handed with +Y up and the ground in the XZ plane. Position
values are in collision-world units. Runtime integration must explicitly supply
the world-to-metre conversion; distance settings below already use metres.

| Contract | Optional fields and validation |
| --- | --- |
| `GameAudioPlaybackOptions` | `volume` and `reverbSend`: [0, 1]; `loop`: boolean; `playbackRate`: [0.25, 4]; `startDelaySeconds` and `fadeInSeconds`: [0, 60]; `offsetSeconds` and `loopStartSeconds`: [0, 86400]; `durationSeconds`: (0, 86400]; `loopEndSeconds`: greater than the loop start and at most 86400. |
| `GameAudioEmitter` | Required finite `position` tuple; optional `emitterId`, non-zero finite `orientation`, positive `refDistanceMeters` and `maxDistanceMeters`, `rolloffFactor`: [0, 10], cone angles: [0, 360] degrees, `coneOuterGain`: [0, 1], and boolean `occlusion`. Maximum distance and outer angle must not be below their supplied reference/inner values. |
| `GameAudioAssetRef` | Optional `mimeType` (1–128 characters), `durationSeconds` (0–86400, exclusive of zero), integer `channels` (1–32), and integer `sampleRateHz` (8000–384000). Existing optional URI (1–2048 characters) and content hash (1–256 characters) remain portable. |
| `PlayGameAudioCommand.caption` | Optional user-facing caption, at most 4000 characters; render it as text and keep it out of telemetry. |

`startDelaySeconds` is relative to the audio clock after asset readiness. It does
not synchronize independently loaded stems; schedule those from one runtime audio
clock after preloading. `durationSeconds` is the amount of source content to play.
`reverbSend` is an authored send to a shared room impulse response; the core does
not synthesize or trace reflections. Optional asset metadata is descriptive and
does not replace checks against the decoded asset.

`isGameAudioCommand(unknown)` validates known fields without mutation, asset
loading, network requests or browser globals. Unknown fields are tolerated for
forward compatibility. URI resolution and protocol restrictions belong to the
runtime, so core validation accepts engine-local URIs such as `asset://`. Snapshot
commands before retaining them across asynchronous work if other code can mutate
the input. `getGameAudioPriorityRank` orders `background`, `normal`, `important`,
and `critical` as 0, 1, 2, and 3 respectively; it does not itself steal voices or
apply ducking.

## Delivery status and rollout

The host remains the source of truth for remote flag evaluation. Core validation
continues to work when `game.audio.foundation.enabled` is off; a playback runtime
must honor the evaluated flag and stop/disable playback on rollback. No product
access capability is introduced by these data contracts.

This implementation covers the collision-aware playback contract slice of
[Task #1](https://github.com/Plasius-LTD/game-audio/issues/1). Queue policy, bus
snapshots, preference persistence, cooldown policy and telemetry remain separate
acceptance criteria; local validation does not imply package release or full Task
completion. See the [scoped design](./docs/design/collision-aware-playback-contracts.md)
and [ADR 0003](./docs/adrs/adr-0003-collision-aware-playback-contracts.md).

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
