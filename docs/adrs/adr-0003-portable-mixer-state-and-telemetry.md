# ADR 0003: Portable Mixer State and Whitelisted Speech Telemetry

- Status: Accepted
- Date: 2026-12-01
- Tasks: #41, #42; Plasius-LTD/plasius-ltd-site#890, #893
- Flags: `game.audio.foundation.enabled`, `game.audio.tts-playback.enabled`

## Decision

Keep transport/preference intent in the engine-agnostic command union. Validate
complete preference updates with a pure atomic reducer; devices, scheduling and
remote evaluation remain adapter/host responsibilities. Named snapshot IDs
provide idempotency. Bound music layer descriptors, voice capacity and metadata.
Share priority-aware ducking policy across adapters rather than duplicating it.

Telemetry retains the existing default shape. Explicit speech-metadata opt-in
adds only bounded opaque IDs, language and known reason codes. Never spread
commands, raw errors, asset URLs, captions or positions into telemetry.

## Consequences

Existing play/stop shapes and policy methods remain available. Exhaustive command
handlers must add the new union members when upgrading. Hosts enforce current
remote rollout decisions before applying mixer commands. Disabling foundation
stops playback; disabling TTS retains captions and removes speech admission.
Tests pin atomic rejection, repeats, priority preemption and privacy redaction.

See [the protocol design](../design/mixer-command-protocol.md) and
[TDR 0001](../tdrs/tdr-0001-mixer-command-protocol.md).
