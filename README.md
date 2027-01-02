# @plasius/game-audio

Regional `ambient` and `music` commands both require the remotely evaluated
`game.audio.music.enabled` decision, in addition to foundation. Music rollback
therefore disables the complete authored score/ambience state.

## Playback Policy

`createGameAudioPolicy({ flags, maximumVoices, maximumVoicesByBus })` admits commands without browser APIs.
Pass fresh stored rollout decisions with `setFlags`; missing flags fail closed.
`plan(command, nowEpochMs)` reserves a voice on `ready`. Release it on completion,
load failure, stop, or cancellation. A `deferred` dialogue decision can be retried
by the host after the current utterance ends. The host owns a bounded queue.
`replace` returns the speech command IDs to cancel before playback.

An active command ID remains reserved even after 512 other admissions.
A retry that reaches duplicate checking returns `duplicate` without replacing
the voice or cancelling another command. Releasing the voice leaves the
512 most recently admitted IDs in the retry history. Once an ID is no longer
active or in that history, normal admission rules apply again.

The host evaluates `game.audio.foundation.enabled`. To roll back, disable the
foundation in the host or restore the last verified package version. Continue
releasing outstanding reservations on every terminal path.

Commands accept loop/offset/fade, transition IDs, cooldown, spatial gain/filter/pan,
and caption/visual/haptic fallbacks. Transition IDs make active music updates
idempotent. Typed global pause/resume, `update-bus` and `update-snapshot`
commands share the portable command union; adapters still own their execution.
Use `reduceGameAudioMixerSnapshot` to validate a complete preference update before
applying it. Repeated named snapshots are no-ops, and invalid values never cause
partial preference mutation. Exhaustive adapter command handlers must account
for these additional union members. Speech metadata
accepts `@plasius/ai-speech` playable references, speaker/voice/language IDs and
subtitle cue references without provider credentials or synthesis requests.
`snapshot()`, `setVolume()` and `setMuted()` provide portable mixer policy.
`createAudioTelemetry()` retains its four-field default. Opt into bounded speech
IDs/language with `{ includeSpeechMetadata: true, reasonCode: "master-muted" }`;
unknown reason codes and malformed IDs/languages are omitted/redacted. Caption
text, URLs, positions and provider secrets are never copied. Do not put private
content into identifiers.

Higher-priority voices can displace lower-priority voices within global/per-bus
limits; equal-priority warnings are not displaced. `getGameAudioDuckingGain`
provides shared speech/critical-gameplay ducking without masking critical/System
cues. Apply `GAME_AUDIO_REDUCED_INTENSITY_VOLUMES` through normal volume controls
for a conservative host preset.

`GameAudioMusicState` describes up to eight authored music/ambient layers,
regional identity and bounded transition time. Validate it with
`validateGameAudioMusicState` before mutating an adapter. Spatial hints now
include separate distance gain, spread and reverb-send fields so adapters can
disable obstacle filtering without losing basic distance behavior.

`createGameAudioSystemCue` builds notification, warning, invalid-action, cooldown,
achievement, diagnostic and Player System commands. It requires a caption,
visual, haptic or persistent fallback and supplies bounded cooldown and
conservative gain defaults. Warning priority does not bypass master mute.

## Committed Ground Contact Effects

`createGroundContactCueTracker({ streamId, strideMeters, maximumTravelPerSampleMeters,
materialCues, signal })` consumes consecutive committed physical support samples,
not input intent or elapsed-time animation. The host supplies grounded state,
actual position, current support contact point and an explicitly approved
material-to-cue class map. The tracker emits a stable once-only distance receipt
with contact position and deterministic seed. Stationary, airborne, unknown
support, missing revisions, teleport/discontinuity, replay and cancelled streams
do not emit cues. A new stream requires a unique host visit identity.

`createGroundContactCueWave(cueClass, seed)` returns a bounded mono 24 kHz
PCM16 WAVE byte array containing an original procedural single-shot
non-musical grass, earth, stone or wood impact transient. It contains no
recording, melody, provider call or music. A host can use this original
diagnostic cue or supply its own authorized material assets; the engine
does not infer physical support, assign material from render color, grant
audio access, or own an audible playback device. Existing spatial and web
adapters still own admission, attenuation, lifecycle, mute and cancellation
of pending or playing sources.

Protocol design: [mixer commands](docs/design/mixer-command-protocol.md).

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
