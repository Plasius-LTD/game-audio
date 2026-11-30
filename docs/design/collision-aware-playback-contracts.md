# Collision-aware playback contracts

- Date: 2026-11-30
- Delivery slice: [game-audio #1](https://github.com/Plasius-LTD/game-audio/issues/1)
- Parent Feature: [site #885](https://github.com/Plasius-LTD/plasius-ltd-site/issues/885)
- Parent Story: [site #890](https://github.com/Plasius-LTD/plasius-ltd-site/issues/890)
- Rollout flag: `game.audio.foundation.enabled`

## Outcome and boundary

Extend the existing play command with optional playback settings, a world-space
emitter and an accessible caption. Extend asset references with optional technical
metadata. Existing play and stop commands remain valid; no command discriminants,
bus names or categories change. The package stays browser and renderer independent.

World vectors are immutable three-number tuples matching the collision world:
right handed, +Y up, XZ ground plane. Positions remain in world units. Runtime
adapters explicitly convert to metres using a host-supplied scale. Emitter distance
settings use metres. Orientation is a non-zero direction, not a position.

Playback settings cover gain, looping and loop points, offset, rate, fade-in,
duration, authored reverb send and a relative start delay. The start delay is measured on the audio
clock after asset readiness; it is not a wall-clock timestamp or a guarantee of
synchronization between independently loaded assets. Scheduling synchronized
music stems remains a runtime concern.

## Acceptance criteria

- Optional fields are available as documented exported TypeScript interfaces.
- A validator accepts legacy and rich play/stop commands, rejects malformed known
  fields, invalid enums, non-finite values and reversed ranges, and tolerates
  unknown fields for forward compatibility.
- TTS references describe audio assets; no speech generation, credentials or raw
  text processing is added. Captions are presentation data, never telemetry.
- World positions and captions never appear in validation errors or telemetry.
- Priority ranks are deterministic and retain the existing priority names.
- Tests cover all categories, both command variants, metadata and numeric limits.
- README, Unreleased changelog, ADR and package validation are updated.

## Validation and resource boundaries

Identifiers remain bounded to 100 ASCII identifier characters. URI resolution and
protocol policy belong to each runtime; the core accepts non-empty URI strings up
to 2,048 characters, including engine-local `asset://` forms. Captions are bounded
to 4,000 characters. Duration, offset and loop points are bounded to 24 hours;
start delay and fade-in are bounded to 60 seconds. Volume, reverb send and cone outer gain are
in [0, 1], playback rate in [0.25, 4], cones in [0, 360] degrees, and attenuation
rolloff in [0, 10]. All positions and direction components must be finite.

The validator validates shape and declared metadata; it does not fetch assets,
verify hashes, prove codec support or substitute for runtime checks against the
decoded duration. Unknown fields are ignored. Callers must copy values they retain
across asynchronous work if the input object may be mutated by its owner.

## Rollout and remaining work

The host evaluates the existing remotely controlled foundation flag. Disabling it
prevents playback through the runtime; portable data validation itself remains
available. This change introduces no account entitlement or product UI.

This delivery slice does not complete the broader Task #1 requirements for queue
policy, bus snapshots, preference persistence, cooldown policy and telemetry.
Package publication must use the approved CD workflow before production consumers
depend on these new exports. Project status and release completion are not implied
by local validation.
