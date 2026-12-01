# TDR 0001: Mixer Command Execution

Status: Accepted. Related ADR: 0003.

1. Validate identity/category/priority/time and the entire update payload first.
2. Apply host-evaluated foundation/category flags and command deadlines.
3. Reduce preferences without side effects, then execute adapter transport and
   volume operations. Do not partially apply malformed snapshots.
4. Preserve snapshot IDs and unchanged authored layer identities across retries.
5. Admit voices through bounded global/per-bus policy. Apply returned cancellation
   IDs before allocating replacement voices; release on every terminal path.
6. Compute speech/critical-event ducking with the shared helper. System and
   critical cues retain their own gain, while master mute always applies.
7. Emit only whitelisted telemetry. Provider exceptions remain outside the event
   contract; captions are a separate presentation channel.

Validate with deterministic unit tests, >=80% coverage/changed-source LCOV,
typecheck, lint, pack checks and main CI/CD. No new dependency or environment
override is required; the existing foundation/TTS flags are the rollback path.
