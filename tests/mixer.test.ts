import { describe, expect, it } from "vitest";
import {
  reduceGameAudioMixerSnapshot, getGameAudioDuckingGain, createAudioTelemetry,
  createGameAudioPolicy, GAME_AUDIO_REDUCED_INTENSITY_VOLUMES, validateGameAudioMusicState,
  createGameAudioSystemCue, GAME_AUDIO_SYSTEM_CUE_CLASSES,
  type GameAudioMixerSnapshot, type GameAudioCommandBase, type PlayGameAudioCommand,
} from "../src/index.js";

const base: GameAudioCommandBase = { commandId: "update-1", category: "music", priority: "normal", issuedAtEpochMs: 1 };
const initial: GameAudioMixerSnapshot = { muted: false, activeVoices: 2, volumes: { master: 0.8, music: 0.7 } };
const play = (id: string, priority: PlayGameAudioCommand["priority"] = "normal"): PlayGameAudioCommand => ({ ...base,
  type: "play", commandId: id, category: "sfx", priority, asset: { assetId: id, kind: "buffer" } });

describe("portable mixer commands", () => {
  it("reduces transport and bus preferences without mutating prior state", () => {
    const paused = reduceGameAudioMixerSnapshot(initial, { ...base, type: "pause" });
    expect(paused.paused).toBe(true);
    expect(reduceGameAudioMixerSnapshot(paused, { ...base, type: "resume" }).paused).toBe(false);
    const updated = reduceGameAudioMixerSnapshot(paused, { ...base, type: "update-bus", bus: "music", volume: 0.3 });
    expect(updated.volumes).toEqual({ master: 0.8, music: 0.3 });
    expect(initial.volumes.music).toBe(0.7);
    expect(Object.isFrozen(updated.volumes)).toBe(true);
  });
  it("applies named snapshots atomically and suppresses repeat state delivery", () => {
    const update = { ...base, type: "update-snapshot" as const, snapshot: { snapshotId: "quiet", muted: true, volumes: { music: 0.1, sfx: 0.2 } } };
    const next = reduceGameAudioMixerSnapshot(initial, update);
    expect(next).toMatchObject({ muted: true, snapshotId: "quiet", volumes: { master: 0.8, music: 0.1, sfx: 0.2 } });
    expect(reduceGameAudioMixerSnapshot(next, { ...update, snapshot: { ...update.snapshot, muted: false } })).toBe(next);
    expect(() => reduceGameAudioMixerSnapshot(initial, { ...update, snapshot: { ...update.snapshot, volumes: { music: 0.1, sfx: NaN } } })).toThrow(RangeError);
    expect(initial).toEqual({ muted: false, activeVoices: 2, volumes: { master: 0.8, music: 0.7 } });
  });
  it("rejects malformed command and snapshot inputs", () => {
    for (const command of [null, { ...base, type: "unknown" }, { ...base, type: "pause", commandId: "bad/id" },
      { ...base, type: "pause", priority: "unknown" }, { ...base, type: "update-bus", bus: "unknown", volume: 1 },
      { ...base, type: "update-bus", bus: "sfx", volume: 2 },
      { ...base, type: "update-snapshot", snapshot: { snapshotId: "bad/id" } },
      { ...base, type: "update-snapshot", snapshot: { snapshotId: "ok", muted: "yes" } },
      { ...base, type: "update-snapshot", snapshot: { snapshotId: "ok", volumes: { unknown: 0.5 } } }]) {
      expect(() => reduceGameAudioMixerSnapshot(initial, command as never)).toThrow(RangeError);
    }
    expect(() => reduceGameAudioMixerSnapshot({ ...initial, volumes: { music: Infinity } }, { ...base, type: "pause" })).toThrow();
    for (const invalid of [{ ...initial, activeVoices: 257 }, { ...initial, paused: "yes" }, { ...initial, snapshotId: "bad/id" }]) {
      expect(() => reduceGameAudioMixerSnapshot(invalid as never, { ...base, type: "pause" })).toThrow();
    }
    expect(reduceGameAudioMixerSnapshot(initial, { ...base, type: "update-snapshot", snapshot: { snapshotId: "paused", paused: true } }).paused).toBe(true);
    expect(reduceGameAudioMixerSnapshot(initial, { ...base, type: "update-snapshot", snapshot: { snapshotId: "empty" } }).muted).toBe(false);
  });
  it("validates bounded music layers and reduced-intensity preferences", () => {
    const state = { stateId: "region-1", transitionSeconds: 0.5, layers: [{ layerId: "score", bus: "music" as const,
      asset: { assetId: "score", kind: "stream" as const, uri: "/score.ogg" }, gain: 0.5 }] };
    expect(validateGameAudioMusicState(state)).toBe(true);
    for (const bad of [null, { ...state, stateId: "bad/id" }, { ...state, regionId: "bad/id" }, { ...state, transitionSeconds: -1 },
      { ...state, transitionSeconds: Infinity }, { ...state, transitionSeconds: 11 }, { ...state, layers: null },
      { ...state, layers: Array(9).fill(state.layers[0]) }, { ...state, layers: [state.layers[0], state.layers[0]] },
      { ...state, layers: [{ ...state.layers[0], bus: "system" }] },
      { ...state, layers: [{ ...state.layers[0], gain: NaN }] },
      { ...state, layers: [{ ...state.layers[0], loop: "yes" }] },
      { ...state, layers: [{ ...state.layers[0], offsetSeconds: -1 }] },
      { ...state, layers: [{ ...state.layers[0], offsetSeconds: 90_000 }] },
      { ...state, layers: [{ ...state.layers[0], asset: { assetId: "x", kind: "buffer", uri: "" } }] },
      { ...state, layers: [{ ...state.layers[0], asset: { assetId: "x", kind: "invalid" } }] }]) expect(validateGameAudioMusicState(bad)).toBe(false);
    expect(GAME_AUDIO_REDUCED_INTENSITY_VOLUMES.sfx).toBeLessThan(1);
  });
});

describe("bounded priority and shared ducking", () => {
  it("respects per-bus limits and displaces only lower priority voices", () => {
    const policy = createGameAudioPolicy({ flags: { foundation: true, systemSounds: true }, maximumVoices: 2, maximumVoicesByBus: { sfx: 1 } });
    expect(policy.plan(play("background", "background"), 1).status).toBe("ready");
    expect(policy.plan(play("normal"), 1).cancelCommandIds).toEqual(["background"]);
    expect(policy.plan(play("same"), 1).status).toBe("limited");
    expect(policy.plan({ ...play("warning", "critical"), category: "system" }, 1).status).toBe("ready");
    expect(policy.plan(play("important", "important"), 1).cancelCommandIds).toEqual(["normal"]);
    expect(policy.plan(play("critical", "critical"), 1).cancelCommandIds).toEqual(["important"]);
    expect(policy.snapshot().activeVoices).toBe(2);
    expect(() => createGameAudioPolicy({ flags: {}, maximumVoicesByBus: { sfx: 0 } })).toThrow();
    expect(() => createGameAudioPolicy({ flags: {}, maximumVoicesByBus: { unknown: 2 } as never })).toThrow();
    expect(policy.plan({ ...play("invalid"), priority: "invalid" } as never, 1).status).toBe("invalid");
    expect(policy.plan({ ...play("bad-asset"), asset: { assetId: "", kind: "buffer" } }, 1).status).toBe("invalid");
    expect(createGameAudioPolicy({ flags: { foundation: "true", ttsPlayback: true } as never }).plan({ ...play("malformed-flag"), category: "tts" }, 1).status).toBe("disabled");
    const global = createGameAudioPolicy({ flags: { foundation: true, music: true }, maximumVoices: 1 });
    global.plan({ ...play("score", "background"), category: "music" }, 1);
    expect(global.plan(play("impact", "critical"), 1).cancelCommandIds).toEqual(["score"]);
  });
  it("ducks music/ambience/effects for speech and critical gameplay, preserving warnings", () => {
    const speech = { ...play("speech"), category: "tts" as const };
    expect(getGameAudioDuckingGain({ bus: "music", priority: "normal" }, [speech])).toBe(0.25);
    expect(getGameAudioDuckingGain({ bus: "ambient", priority: "background" }, [play("impact", "critical")])).toBe(0.25);
    expect(getGameAudioDuckingGain({ bus: "sfx", priority: "normal" }, [speech])).toBe(0.5);
    expect(getGameAudioDuckingGain({ bus: "system", priority: "critical" }, [speech])).toBe(1);
    expect(getGameAudioDuckingGain({ bus: "sfx", priority: "critical" }, [speech])).toBe(1);
    expect(getGameAudioDuckingGain({ bus: "music", priority: "normal" }, [play("ordinary")])).toBe(1);
    expect(getGameAudioDuckingGain({ bus: "music", priority: "normal" }, [{ ...play("warning", "critical"), category: "ui" }])).toBe(0.25);
    expect(getGameAudioDuckingGain({ bus: "tts", priority: "normal" }, [speech])).toBe(1);
  });
});

describe("speech telemetry opt-in", () => {
  it("whitelists bounded IDs/language/reasons without caption or source content", () => {
    const command = { ...play("utterance"), category: "tts" as const, asset: { assetId: "cached", kind: "tts" as const, uri: "https://private.example/audio" },
      speech: { utteranceId: "utt-1", voiceProfileId: "voice-1", language: "en-GB", privacyClass: "private" as const, text: "sensitive" },
      fallback: { caption: "sensitive" }, position: [1, 2, 3], secret: "sensitive" };
    const event = createAudioTelemetry(command, "muted", { includeSpeechMetadata: true, reasonCode: "master-muted" });
    expect(event).toEqual({ commandId: "utterance", assetId: "cached", category: "tts", status: "muted", utteranceId: "utt-1", voiceProfileId: "voice-1", language: "en-GB", reasonCode: "master-muted" });
    expect(JSON.stringify(event)).not.toMatch(/sensitive|https:|position|secret/);
    expect(createAudioTelemetry(command, "ready")).not.toHaveProperty("utteranceId");
    expect(createAudioTelemetry(command, "ready", { includeSpeechMetadata: "true" as never })).not.toHaveProperty("utteranceId");
  });
  it("omits malformed metadata and never emits URLs as telemetry identifiers", () => {
    const command = { ...play("safe"), asset: { assetId: "https://private.example/id", kind: "buffer" as const }, speech: { utteranceId: "raw phrase with spaces", voiceProfileId: "bad/id", language: "secret content" } };
    const event = createAudioTelemetry(command, "invalid", { includeSpeechMetadata: true, reasonCode: "secret" as never });
    expect(event.assetId).toBe("redacted");
    expect(event).not.toHaveProperty("utteranceId");
    expect(event).not.toHaveProperty("voiceProfileId");
    expect(event).not.toHaveProperty("language");
    expect(event).not.toHaveProperty("reasonCode");
    expect(createAudioTelemetry({ ...command, commandId: "bad/id", category: "secret" } as never, "secret" as never)).toMatchObject({ commandId: "redacted", category: "diagnostic", status: "invalid" });
  });
});

describe("System cue contracts", () => {
  it("supplies class priority/cooldown and preserves non-audio fallbacks under mute/rollback", () => {
    expect(GAME_AUDIO_SYSTEM_CUE_CLASSES).toContain("achievement");
    const cue = createGameAudioSystemCue({ commandId: "warning-1", issuedAtEpochMs: 1,
      cueClass: "warning", asset: { assetId: "warning", kind: "system" }, fallback: { caption: "Warning" } });
    expect(cue).toMatchObject({ category: "system", bus: "system", priority: "critical", cooldownMs: 1000, system: { cueClass: "warning" } });
    const policy = createGameAudioPolicy({ flags: { foundation: true, systemSounds: true } });
    expect(policy.plan(cue, 1).status).toBe("ready");
    policy.release(cue.commandId);
    expect(policy.plan({ ...cue, commandId: "warning-2" }, 2).status).toBe("cooldown");
    policy.setMuted(true);
    expect(policy.plan({ ...cue, commandId: "warning-3" }, 3)).toMatchObject({ status: "muted", fallback: { caption: "Warning" } });
    policy.setFlags({ foundation: true, systemSounds: false });
    expect(policy.plan({ ...cue, commandId: "warning-4" }, 4).status).toBe("disabled");
    expect(createGameAudioSystemCue({ commandId: "diagnostic", issuedAtEpochMs: 1, cueClass: "diagnostic", asset: cue.asset,
      fallback: { visualStateId: "diagnostic-visible" }, priority: "important", cooldownMs: 200 }).priority).toBe("important");
  });
  it("rejects unknown classes and invalid/audio-only fallback metadata", () => {
    const input = { commandId: "cue", issuedAtEpochMs: 1, cueClass: "notification" as const, asset: { assetId: "cue", kind: "system" as const }, fallback: { caption: "Notice" } };
    for (const invalid of [{ ...input, cueClass: "unknown" }, { ...input, fallback: {} }, { ...input, cooldownMs: -1 },
      { ...input, fallback: { hapticPattern: [-1] } }, { ...input, fallback: { caption: "x".repeat(2001) } }]) {
      expect(() => createGameAudioSystemCue(invalid as never)).toThrow(RangeError);
    }
    expect(createGameAudioSystemCue({ ...input, fallback: { hapticPattern: [20, 30], persistentNotificationId: "notice" } }).fallback?.hapticPattern).toEqual([20, 30]);
  });
});
