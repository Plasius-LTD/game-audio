import { describe, expect, it } from "vitest";
import { createGameAudioPolicy, createAudioTelemetry, type PlayGameAudioCommand } from "../src/index.js";

const play = (commandId: string, category: PlayGameAudioCommand["category"] = "sfx"): PlayGameAudioCommand => ({
  type: "play", commandId, category, priority: "normal", issuedAtEpochMs: 100,
  asset: { assetId: "cue", kind: "buffer", uri: "/cue.wav" },
});

describe("audio policy", () => {
  it("applies the remotely evaluated music flag to regional ambience", () => {
    const policy = createGameAudioPolicy({ flags: { foundation: true, music: false } });
    expect(policy.plan(play("ambient-off", "ambient"), 100).status).toBe("disabled");
    policy.setFlags({ foundation: true, music: true });
    expect(policy.plan(play("ambient-on", "ambient"), 100).status).toBe("ready");
  });
  it("fails closed on flags and preserves fallback metadata", () => {
    const policy = createGameAudioPolicy({ flags: { foundation: false } });
    expect(policy.plan(play("disabled"), 100).status).toBe("disabled");
    policy.setFlags({ foundation: true, ttsPlayback: false });
    expect(policy.plan(play("speech", "tts"), 100).status).toBe("disabled");
    policy.setMuted(true);
    expect(policy.plan(play("muted"), 100).status).toBe("muted");
  });
  it("bounds voices, suppresses retries, enforces deadlines and cooldown", () => {
    const policy = createGameAudioPolicy({ flags: { foundation: true }, maximumVoices: 1 });
    expect(policy.plan({ ...play("old"), deadlineEpochMs: 99 }, 100).status).toBe("expired");
    expect(policy.plan({ ...play("one"), cooldownMs: 500 }, 100).status).toBe("ready");
    expect(policy.plan(play("one"), 100).status).toBe("duplicate");
    expect(policy.plan(play("two"), 100).status).toBe("limited");
    policy.release("one");
    expect(policy.plan(play("three"), 110).status).toBe("cooldown");
    expect(policy.plan(play("four"), 600).status).toBe("ready");
    expect(policy.snapshot().activeVoices).toBe(1);
  });
  it.each([511, 512, 513, 1536])("preserves a live reservation across %i other admissions", (count) => {
    const policy = createGameAudioPolicy({ flags: { foundation: true }, maximumVoices: 2 });
    const held = { ...play("held"), transitionId: "original" };
    expect(policy.plan(held, 100).status).toBe("ready");
    for (let i = 0; i < count; i++) {
      const other = play("other-" + i);
      expect(policy.plan(other, 100).status).toBe("ready");
      policy.release(other.commandId);
    }

    const retry = policy.plan(play("held"), 100);
    expect(retry.status).toBe("duplicate");
    expect(retry.cancelCommandIds).toEqual([]);
    expect(policy.snapshot().activeVoices).toBe(1);
    expect(policy.plan({ ...held, commandId: "same-transition" }, 100).status).toBe("duplicate");

    policy.release("held");
    expect(policy.snapshot().activeVoices).toBe(0);
    expect(policy.plan(held, 100).status).toBe(count < 512 ? "duplicate" : "ready");
  });
  it("serializes dialogue, supports interrupt and category volumes", () => {
    const policy = createGameAudioPolicy({ flags: { foundation: true, ttsPlayback: true } });
    const speech = { ...play("first", "tts"), speech: { utteranceId: "utterance", interrupt: "queue" as const } };
    expect(policy.plan(speech, 100).status).toBe("ready");
    expect(policy.plan({ ...speech, commandId: "second" }, 100).status).toBe("deferred");
    expect(policy.plan({ ...speech, commandId: "third", speech: { ...speech.speech, interrupt: "replace" } }, 100).cancelCommandIds).toEqual(["first"]);
    policy.setVolume("tts", 0);
    expect(policy.plan({ ...speech, commandId: "silent" }, 100).status).toBe("muted");
    expect(() => policy.setVolume("sfx", NaN)).toThrow();
    expect(() => createGameAudioPolicy({ flags: {}, maximumVoices: 0 })).toThrow();
  });
  it("rejects malformed commands and exposes only whitelisted telemetry", () => {
    const policy = createGameAudioPolicy({ flags: { foundation: true } });
    expect(policy.plan({ ...play("bad"), gain: NaN }, 100).status).toBe("invalid");
    const command = { ...play("private"), speech: { utteranceId: "safe", text: "private" }, secret: "private" };
    const telemetry = createAudioTelemetry(command, "ready");
    expect(telemetry).toEqual({ commandId: "private", assetId: "cue", category: "sfx", status: "ready" });
    expect(JSON.stringify(telemetry)).not.toContain("private\"}");
  });
});
