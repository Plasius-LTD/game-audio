# Portable Mixer Command Protocol

Status: Accepted implementation plan
Tasks: #3, #41 and #42. Features: Plasius-LTD/plasius-ltd-site#885, #886 and #888.
Flags: `game.audio.foundation.enabled`, `game.audio.tts-playback.enabled`,
`game.audio.music.enabled` and `game.audio.system-sounds.enabled`.

Extend the existing play/stop union with global pause/resume, category bus-volume
updates and named preference snapshots. A pure reducer validates the entire
input before returning a frozen snapshot; invalid updates never partially alter
preferences. Snapshot identity makes repeated state delivery idempotent. Adapters
still own resource lifecycle and must apply current remote flags and deadlines.

Voice admission remains bounded and deterministic. Optional per-bus limits share
the global cap. Higher-priority commands may displace lower-priority voices,
never equal/greater-priority warnings. Shared ducking rules preserve System and
critical cues while reducing music/ambience/non-critical effects for speech or
critical gameplay. A reduced-intensity preset uses the same category controls.
Typed System cue classes supply bounded cooldown/priority/gain defaults and
require non-audio fallback metadata. Warnings never bypass master mute.

Telemetry remains a whitelist. Optional speech IDs, language and known reason
codes do not admit utterance/caption text, exact positions, URLs or secrets.
Malformed identifiers are replaced/omitted, not copied into events. Existing
four-field events remain unchanged unless the caller opts into speech metadata.

Tests cover invalid/atomic updates, repeats, priority/capacity boundaries,
disabled/muted policy and redaction. Maintain >=80% coverage and changed-source
LCOV. Rollback is the existing foundation/TTS flags; no environment override or
provider integration is introduced. Publish only through main CI/CD.
