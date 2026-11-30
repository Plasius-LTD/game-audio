import { describe, expect, it } from "vitest";
import {
  GAME_AUDIO_BUSES,
  GAME_AUDIO_CATEGORIES,
  getGameAudioPriorityRank,
  isGameAudioCommand,
  type GameAudioCommand,
  type GameAudioEmitter,
  type GameAudioPlaybackOptions,
  type GameAudioVector3,
} from "../src/index.js";

const legacyPlay = {
  type: "play",
  commandId: "footstep.1",
  category: "sfx",
  priority: "normal",
  issuedAtEpochMs: 1,
  asset: { assetId: "footstep-stone-01", kind: "buffer", uri: "asset://footstep.ogg" },
} as const;

describe("portable playback contracts", () => {
  it("keeps legacy commands and every existing category and bus valid", () => {
    expect(isGameAudioCommand(legacyPlay)).toBe(true);
    for (const category of GAME_AUDIO_CATEGORIES) {
      for (const bus of GAME_AUDIO_BUSES) {
        expect(isGameAudioCommand({ ...legacyPlay, category, bus })).toBe(true);
      }
    }
    expect(isGameAudioCommand({ ...legacyPlay, type: "stop", targetCommandId: "footstep.1" })).toBe(true);
    expect(isGameAudioCommand({ ...legacyPlay, type: "stop", asset: undefined })).toBe(true);
  });

  it("represents a captioned moving emitter with authored playback and asset metadata", () => {
    const position: GameAudioVector3 = [2, 1.7, -3];
    const spatial: GameAudioEmitter = {
      emitterId: "npc-1",
      position,
      orientation: [0, 0, -1],
      refDistanceMeters: 1,
      maxDistanceMeters: 80,
      rolloffFactor: 1,
      coneInnerAngle: 90,
      coneOuterAngle: 180,
      coneOuterGain: 0.4,
      occlusion: true,
    };
    const playback: GameAudioPlaybackOptions = {
      volume: 0.8,
      loop: true,
      loopStartSeconds: 2,
      loopEndSeconds: 8,
      offsetSeconds: 3,
      playbackRate: 1,
      fadeInSeconds: 0.05,
      startDelaySeconds: 0.02,
      durationSeconds: 12,
      reverbSend: 0.3,
    };
    const command: GameAudioCommand = {
      ...legacyPlay,
      spatial,
      playback,
      caption: "The blacksmith calls from behind the door.",
      asset: {
        assetId: "blacksmith-greeting",
        kind: "tts",
        uri: "/audio/blacksmith.opus",
        contentHash: "sha256-example",
        mimeType: "audio/ogg; codecs=opus",
        durationSeconds: 12,
        channels: 1,
        sampleRateHz: 48_000,
      },
    };
    expect(isGameAudioCommand(command)).toBe(true);
  });

  it("accepts all asset kinds without provider or URI protocol assumptions", () => {
    for (const kind of ["buffer", "stream", "tts", "music-stem", "system"] as const) {
      expect(isGameAudioCommand({ ...legacyPlay, asset: { assetId: "asset", kind } })).toBe(true);
    }
    expect(isGameAudioCommand({ ...legacyPlay, futureField: 1, playback: { futureOption: true } })).toBe(true);
  });

  it.each([null, undefined, [], 1, "play", true])("rejects non-command input %j", (input) => {
    expect(isGameAudioCommand(input)).toBe(false);
  });

  it.each([
    { type: "queue" }, { commandId: "" }, { commandId: "bad id" },
    { commandId: "x".repeat(101) }, { commandId: 1 },
    { category: "speech" }, { priority: "highest" }, { bus: "effects" },
    { issuedAtEpochMs: Number.NaN }, { issuedAtEpochMs: Infinity },
    { issuedAtEpochMs: "1" }, { deadlineEpochMs: Number.NaN },
    { caption: "x".repeat(4_001) }, { caption: 1 },
  ])("rejects malformed command fields %j", (fields) => {
    expect(isGameAudioCommand({ ...legacyPlay, ...fields })).toBe(false);
  });

  it.each([
    undefined, null, [], {}, { assetId: "" }, { assetId: "asset", kind: "unknown" },
    { assetId: "asset", kind: "buffer", uri: "" },
    { assetId: "asset", kind: "buffer", uri: "x".repeat(2_049) },
    { assetId: "asset", kind: "buffer", contentHash: "" },
    { assetId: "asset", kind: "buffer", contentHash: "x".repeat(257) },
    { assetId: "asset", kind: "buffer", mimeType: "" },
    { assetId: "asset", kind: "buffer", mimeType: "x".repeat(129) },
    { assetId: "asset", kind: "buffer", durationSeconds: 0 },
    { assetId: "asset", kind: "buffer", durationSeconds: Infinity },
    { assetId: "asset", kind: "buffer", channels: 0 },
    { assetId: "asset", kind: "buffer", channels: 1.5 },
    { assetId: "asset", kind: "buffer", channels: 33 },
    { assetId: "asset", kind: "buffer", sampleRateHz: 7_999 },
    { assetId: "asset", kind: "buffer", sampleRateHz: 384_001 },
    { assetId: "asset", kind: "buffer", sampleRateHz: 48_000.5 },
  ])("rejects malformed asset metadata %j", (asset) => {
    expect(isGameAudioCommand({ ...legacyPlay, asset })).toBe(false);
  });

  it.each([
    null, [], { volume: -0.1 }, { volume: 1.1 }, { loop: 1 },
    { playbackRate: 0 }, { playbackRate: 4.01 }, { playbackRate: Number.NaN },
    { offsetSeconds: -1 }, { offsetSeconds: 86_401 },
    { durationSeconds: 0 }, { durationSeconds: 86_401 },
    { startDelaySeconds: -1 }, { startDelaySeconds: 60.01 },
    { fadeInSeconds: -1 }, { fadeInSeconds: 60.01 },
    { loopStartSeconds: -1 }, { loopEndSeconds: 0 },
    { loopStartSeconds: 10, loopEndSeconds: 5 },
    { loopStartSeconds: 10, loopEndSeconds: 10 },
    { reverbSend: -0.1 }, { reverbSend: 1.1 },
  ])("rejects invalid playback settings %j", (playback) => {
    expect(isGameAudioCommand({ ...legacyPlay, playback })).toBe(false);
  });

  it("accepts playback boundary values and optional loop bounds", () => {
    expect(isGameAudioCommand({ ...legacyPlay, playback: {
      volume: 0, loop: false, loopStartSeconds: 0, loopEndSeconds: 86_400,
      offsetSeconds: 86_400, durationSeconds: 86_400,
      playbackRate: 0.25, fadeInSeconds: 0, startDelaySeconds: 0, reverbSend: 0,
    } })).toBe(true);
    expect(isGameAudioCommand({ ...legacyPlay, playback: {
      volume: 1, loop: true, loopStartSeconds: 2,
      playbackRate: 4, fadeInSeconds: 60, startDelaySeconds: 60, reverbSend: 1,
    } })).toBe(true);
  });

  it.each([
    null, [], {}, { position: [0, 1] }, { position: [0, 1, 2, 3] },
    { position: { x: 0, y: 0, z: 0 } }, { position: [0, Number.NaN, 1] },
    { position: [0, 1, Infinity] }, { position: [0, "1", 2] },
    { position: [0, 0, 0], orientation: [0, 0, 0] },
    { position: [0, 0, 0], orientation: [1, 0] },
    { position: [0, 0, 0], emitterId: "bad id" },
    { position: [0, 0, 0], refDistanceMeters: 0 },
    { position: [0, 0, 0], maxDistanceMeters: 0 },
    { position: [0, 0, 0], refDistanceMeters: 10, maxDistanceMeters: 5 },
    { position: [0, 0, 0], rolloffFactor: -1 },
    { position: [0, 0, 0], rolloffFactor: 11 },
    { position: [0, 0, 0], coneInnerAngle: -1 },
    { position: [0, 0, 0], coneOuterAngle: 361 },
    { position: [0, 0, 0], coneInnerAngle: 180, coneOuterAngle: 90 },
    { position: [0, 0, 0], coneOuterGain: 1.1 },
    { position: [0, 0, 0], occlusion: "true" },
  ])("rejects malformed emitter settings %j", (spatial) => {
    expect(isGameAudioCommand({ ...legacyPlay, spatial })).toBe(false);
  });

  it("accepts unnormalised nonzero orientation and valid emitter boundaries", () => {
    expect(isGameAudioCommand({ ...legacyPlay, spatial: {
      position: [0, 0, 0], orientation: [0, 0, -2],
      refDistanceMeters: 1, maxDistanceMeters: 1, rolloffFactor: 0,
      coneInnerAngle: 0, coneOuterAngle: 360, coneOuterGain: 0, occlusion: false,
    } })).toBe(true);
  });

  it("rejects sparse vectors and non-string priorities without coercing input", () => {
    expect(isGameAudioCommand({ ...legacyPlay, spatial: { position: new Array(3) } })).toBe(false);
    expect(isGameAudioCommand({ ...legacyPlay, priority: Object.create(null) })).toBe(false);
    expect(isGameAudioCommand({ ...legacyPlay, priority: "toString" })).toBe(false);
  });

  it("validates optional stop selectors without requiring a play asset", () => {
    const stop = { ...legacyPlay, type: "stop", asset: undefined };
    expect(isGameAudioCommand({ ...stop, targetCommandId: "" })).toBe(false);
    expect(isGameAudioCommand({ ...stop, targetCommandId: "footstep.1", bus: "sfx" })).toBe(true);
    expect(isGameAudioCommand({ ...stop, deadlineEpochMs: 0 })).toBe(true);
  });

  it("gives a stable numeric ordering to every existing priority", () => {
    expect(["background", "normal", "important", "critical"].map((priority) =>
      getGameAudioPriorityRank(priority as "background" | "normal" | "important" | "critical"),
    )).toEqual([0, 1, 2, 3]);
  });
});
