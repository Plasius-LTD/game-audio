# ADR 0004: Committed material-sensitive ground contact audio

Status: Accepted implementation candidate (#55).

## Context

The audio policy, spatial sampler and platform output already exist. A
movement timer, keypress, sampled screen animation or named material alone
is not evidence of an actual grounded step. Competing scene and rendering
owners may deliver duplicate, speculative, missing or stale samples.

## Decision

Keep the portable contact-to-cue reducer in the game-audio package. Physical
authority and authored material classification remain outside it. Each
host-owned stream supplies ordered consecutive committed support samples,
grounded flag, actual traveled position and support point/material. The
configured maximum travel and cadence bound the result to at most one cue
per sample. A gap, airborne/unknown contact, discontinuity or idle resets
cadence; an old sample does not retire a new committed receipt. A cancellation
ends the stream, rather than allowing historical events to become playable
later. A stream ID is scoped to a host visit; generated IDs must not contain
private information. A host must not present predicted support as committed
evidence, and must not reconstruct gaps.

The original deterministic, bounded PCM16 one-shot generator is a portable
material-transient diagnostic, not a music system or a model of actual
foot anatomy. It does not use recorded sound, external resources or a
provider. The core reducer does not own source activation, source rights,
acoustic transmission, geometry, speech eligibility or source cancellation:
those stay in the existing host/spatial/web contract. Unavailable resident
paths remain fail-closed; known admitted paths use existing propagation.

## Consequences

Different native physics implementations can provide the same contact
contract without audio timers or browser coupling. Host-specific strides,
physical material IDs, clip/PCM selections and exact sampling cadence are
explicit configuration. This does not establish a physical skeleton contact
solver, material map, water/wind event authority or production device
qualification. Tests verify deterministic receipt/PCM replay, gaps, landing,
stationary, unknown, duplicate and cancellation. Native consumer evidence
must independently prove real physical support and audible output.
