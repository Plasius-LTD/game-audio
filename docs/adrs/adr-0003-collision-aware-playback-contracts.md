# ADR 0003: Portable collision-aware playback intent

- Status: Accepted for implementation
- Date: 2026-11-30
- Scope: Playback contract slice of game-audio Task #1
- Parent Feature: Plasius-LTD/plasius-ltd-site#885
- Feature flag: `game.audio.foundation.enabled`

## Context

High-fidelity spatial playback requires source positions, attenuation settings,
authored playback options and accessible captions. The renderer and collision
world use three-number position tuples. Core currently exposes play/stop intent
and stable categories; changing its discriminated command union would force
unrelated consumers to add behavior they do not implement.

## Decision

Add optional `playback`, `spatial` and `caption` properties to existing play
commands and optional technical metadata to asset references. Use readonly
three-number vectors, right handed with +Y up. Positions remain in world units;
runtime adapters explicitly convert them to metres. Distance settings are in
metres. A non-zero orientation is a direction and may be normalized by the runtime.

Export shape validation and deterministic priority ordering from core, with no
browser, renderer, physics or speech-provider dependencies. Keep URI interpretation
in each runtime. Validation tolerates unknown fields for forward compatibility,
requires finite bounded known values, and does not retain input or report its
caption/location in errors. Callers remain responsible for copying mutable input
before asynchronous processing.

Occlusion results and adaptive query budgets belong to `game-audio-spatial`.
Web Audio graph ownership, decoding, cancellation, streams, mixer gains, ducking,
audio-clock scheduling and shared impulse responses belong to `game-audio-web`.
An authored reverb send is playback intent; it is not a claim of traced room
reflection or diffraction. TTS references point to audio assets, not arbitrary
speech generation requests.

The host evaluates the remotely controlled foundation flag. Disabling it prevents
runtime playback while pure command validation remains usable. This change adds
no user entitlement, telemetry export or account capability. Production consumers
must wait for the approved package CD release; local candidate builds are for
integration validation only.

## Consequences

Existing consumers retain compatible play/stop shapes, categories and buses.
Runtimes may incrementally adopt rich fields without coupling core to a browser
or collision engine. Unknown fields can be tolerated across rolling upgrades.

Metadata and valid shape do not prove codec support, asset ownership, content
integrity or decoded duration. Runtimes must enforce their own resource limits
and compare playback ranges against actual media. Independent relative delays
do not provide sample-aligned music stems; those need a common runtime audio clock.

## Validation and remaining scope

Requirement-derived tests cover legacy shapes, all buses/categories, valid rich
commands, malformed metadata, finite vectors, numeric/range boundaries, stop
selectors and every priority rank. The wider Task #1 includes queue, snapshot,
preference and telemetry work beyond this slice and remains open until all its
acceptance criteria and release gates are satisfied.

## References

- [Scoped design](../design/collision-aware-playback-contracts.md)
- [Task #1](https://github.com/Plasius-LTD/game-audio/issues/1)
- [ADR 0001](./adr-0001-package-boundary.md)
