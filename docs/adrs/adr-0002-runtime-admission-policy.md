# ADR 0002: Portable Runtime Admission Policy

Status: Accepted
Date: 2026-11-30

The core package owns deterministic admission and public command metadata.
Adapters own buffers, source lifecycle, queuing, transport and DSP. Hosts provide
stored rollout decisions; missing decisions disable playback. Every admitted
voice must be released on every terminal path. Command history and cooldown maps
are bounded. Dialogue may defer, drop, or replace current speech. Active music
transition IDs suppress repeated state updates. Captions and provider metadata
are excluded from the telemetry projection.

This extends ADR 0001 without introducing browser, React, or provider dependencies.
