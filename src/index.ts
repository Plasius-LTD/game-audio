export interface GameAudioPackageDescriptor {
  readonly packageName: string;
  readonly featureFlagId: string;
  readonly envPrefix: string;
  readonly summary: string;
}

export const GAME_AUDIO_PACKAGE = "@plasius/game-audio";
export const GAME_AUDIO_ENV_PREFIX = "GAME_AUDIO";
export const GAME_AUDIO_FEATURE_FLAG_ID = "game.audio.foundation.enabled";
export const GAME_AUDIO_TTS_FEATURE_FLAG_ID = "game.audio.tts-playback.enabled";
export const GAME_AUDIO_SFX_OCCLUSION_FEATURE_FLAG_ID = "game.audio.sfx-occlusion.enabled";
export const GAME_AUDIO_MUSIC_FEATURE_FLAG_ID = "game.audio.music.enabled";
export const GAME_AUDIO_SYSTEM_SOUNDS_FEATURE_FLAG_ID = "game.audio.system-sounds.enabled";
export const GAME_AUDIO_REACT_PROVIDER_FEATURE_FLAG_ID = "game.audio.react-provider.enabled";

export const gameAudioFeatureFlags = Object.freeze({
  foundation: GAME_AUDIO_FEATURE_FLAG_ID,
  ttsPlayback: GAME_AUDIO_TTS_FEATURE_FLAG_ID,
  sfxOcclusion: GAME_AUDIO_SFX_OCCLUSION_FEATURE_FLAG_ID,
  music: GAME_AUDIO_MUSIC_FEATURE_FLAG_ID,
  systemSounds: GAME_AUDIO_SYSTEM_SOUNDS_FEATURE_FLAG_ID,
  reactProvider: GAME_AUDIO_REACT_PROVIDER_FEATURE_FLAG_ID,
});

export const GAME_AUDIO_BUSES = Object.freeze(["master", "tts", "dialogue", "sfx", "ambient", "music", "system", "diagnostic"] as const);
export type GameAudioBus = (typeof GAME_AUDIO_BUSES)[number];
export const GAME_AUDIO_CATEGORIES = Object.freeze(["tts", "dialogue", "sfx", "ambient", "music", "system", "ui", "diagnostic"] as const);
export type GameAudioCategory = (typeof GAME_AUDIO_CATEGORIES)[number];
export type GameAudioPriority = "background" | "normal" | "important" | "critical";

export interface GameAudioAssetRef {
  readonly assetId: string;
  readonly kind: "buffer" | "stream" | "tts" | "music-stem" | "system";
  readonly uri?: string;
  readonly contentHash?: string;
}

export interface GameAudioCommandBase {
  readonly commandId: string;
  readonly category: GameAudioCategory;
  readonly priority: GameAudioPriority;
  readonly issuedAtEpochMs: number;
  readonly deadlineEpochMs?: number;
}

export interface PlayGameAudioCommand extends GameAudioCommandBase {
  readonly type: "play";
  readonly asset: GameAudioAssetRef;
  readonly bus?: GameAudioBus;
  readonly gain?: number;
  readonly loop?: boolean;
  readonly offsetSeconds?: number;
  readonly fadeSeconds?: number;
  readonly cooldownMs?: number;
  readonly transitionId?: string;
  readonly speech?: GameAudioSpeechMetadata;
  readonly fallback?: GameAudioFallback;
  readonly spatial?: GameAudioSpatialParameters;
}

/** Provider-free metadata accompanying an ai-speech playable reference. */
export interface GameAudioSpeechMetadata {
  readonly utteranceId: string;
  readonly speakerId?: string;
  readonly voiceProfileId?: string;
  readonly language?: string;
  readonly subtitleCueIds?: readonly string[];
  readonly privacyClass?: "public" | "private";
  readonly interrupt?: "queue" | "replace" | "drop";
}

/** Presentation metadata is never copied to telemetry. */
export interface GameAudioFallback {
  readonly caption?: string;
  readonly visualStateId?: string;
  readonly hapticPattern?: readonly number[];
  readonly persistentNotificationId?: string;
}

/** Adapter output from game-audio-spatial. Coordinates stay outside telemetry. */
export interface GameAudioSpatialParameters {
  readonly gain: number;
  readonly lowPassHz: number;
  readonly pan: number;
  readonly hardClipped?: boolean;
}

export interface StopGameAudioCommand extends GameAudioCommandBase {
  readonly type: "stop";
  readonly targetCommandId?: string;
  readonly bus?: GameAudioBus;
}

export type GameAudioCommand = PlayGameAudioCommand | StopGameAudioCommand;

export const packageDescriptor: GameAudioPackageDescriptor = Object.freeze({
  packageName: GAME_AUDIO_PACKAGE,
  featureFlagId: GAME_AUDIO_FEATURE_FLAG_ID,
  envPrefix: GAME_AUDIO_ENV_PREFIX,
  summary: "Engine-agnostic in-game audio contracts for commands, buses, assets, policy, and rollout.",
});

export function isGameAudioBus(value: string): value is GameAudioBus {
  return (GAME_AUDIO_BUSES as readonly string[]).includes(value);
}

export function getDefaultGameAudioBus(category: GameAudioCategory): GameAudioBus {
  if (category === "tts") return "tts";
  if (category === "dialogue") return "dialogue";
  if (category === "ambient") return "ambient";
  if (category === "music") return "music";
  if (category === "system" || category === "ui") return "system";
  if (category === "diagnostic") return "diagnostic";
  return "sfx";
}

export type GameAudioFlags = Partial<Record<keyof typeof gameAudioFeatureFlags, boolean>>;
export type GameAudioPolicyStatus = "ready" | "disabled" | "muted" | "expired" | "duplicate" | "limited" | "cooldown" | "deferred" | "invalid";
export interface GameAudioPolicyDecision {
  readonly status: GameAudioPolicyStatus;
  readonly bus: GameAudioBus;
  readonly volume: number;
  readonly cancelCommandIds: readonly string[];
  readonly fallback?: GameAudioFallback;
}
export interface GameAudioMixerSnapshot {
  readonly muted: boolean;
  readonly activeVoices: number;
  readonly volumes: Readonly<Partial<Record<GameAudioBus, number>>>;
}
export interface GameAudioPolicy {
  plan(command: PlayGameAudioCommand, nowEpochMs: number): GameAudioPolicyDecision;
  release(commandId: string): void;
  setFlags(flags: GameAudioFlags): void;
  setMuted(muted: boolean): void;
  setVolume(bus: GameAudioBus, volume: number): void;
  snapshot(): GameAudioMixerSnapshot;
}

/** Bounded, deterministic admission policy; adapters release admitted voices on every terminal path. */
export function createGameAudioPolicy(options: { flags: GameAudioFlags; maximumVoices?: number; muted?: boolean }): GameAudioPolicy {
  const maximum = options.maximumVoices ?? 32;
  if (!Number.isInteger(maximum) || maximum < 1 || maximum > 256) throw new RangeError("Invalid voice limit");
  let flags = { ...options.flags };
  let muted = options.muted ?? false;
  const volumes: Partial<Record<GameAudioBus, number>> = {};
  const active = new Map<string, PlayGameAudioCommand>();
  const seen = new Set<string>();
  const cooldown = new Map<string, number>();
  const remember = <T>(map: Map<string, T>, key: string, value: T) => {
    map.set(key, value);
    if (map.size > 512) map.delete(map.keys().next().value as string);
  };
  return {
    plan(command, now) {
      const bus = command.bus ?? getDefaultGameAudioBus(command.category);
      const volume = (volumes.master ?? 1) * (bus === "master" ? 1 : volumes[bus] ?? 1) * (command.gain ?? 1);
      const decision = (status: GameAudioPolicyStatus, cancelCommandIds: readonly string[] = []): GameAudioPolicyDecision => ({ status, bus, volume, cancelCommandIds, ...(command.fallback ? { fallback: command.fallback } : {}) });
      if (!/^[a-z0-9][a-z0-9._-]{0,99}$/iu.test(command.commandId)
        || !GAME_AUDIO_CATEGORIES.includes(command.category) || !isGameAudioBus(bus)
        || !Number.isFinite(now) || !Number.isFinite(command.issuedAtEpochMs)
        || (command.deadlineEpochMs !== undefined && !Number.isFinite(command.deadlineEpochMs))
        || !Number.isFinite(volume) || volume < 0 || volume > 1
        || (command.cooldownMs !== undefined && (!Number.isFinite(command.cooldownMs) || command.cooldownMs < 0 || command.cooldownMs > 60_000))) return decision("invalid");
      const feature = command.category === "tts" || command.category === "dialogue" ? "ttsPlayback"
        : command.category === "music" ? "music" : command.category === "system" || command.category === "ui" ? "systemSounds" : "foundation";
      if (!flags.foundation || flags[feature] !== true) return decision("disabled");
      if (muted || volume === 0) return decision("muted");
      if (command.deadlineEpochMs !== undefined && command.deadlineEpochMs <= now) return decision("expired");
      if (seen.has(command.commandId) || (command.transitionId && [...active.values()].some(value => value.transitionId === command.transitionId))) return decision("duplicate");
      const speech = [...active.values()].filter(value => value.category === "tts" || value.category === "dialogue");
      const isSpeech = command.category === "tts" || command.category === "dialogue";
      if (isSpeech && speech.length && command.speech?.interrupt !== "replace") return decision(command.speech?.interrupt === "drop" ? "limited" : "deferred");
      const cancellations = isSpeech && command.speech?.interrupt === "replace" ? speech.map(value => value.commandId) : [];
      if (active.size - cancellations.length >= maximum) return decision("limited");
      if ((cooldown.get(command.asset.assetId) ?? -Infinity) > now) return decision("cooldown");
      cancellations.forEach(id => active.delete(id));
      active.set(command.commandId, command);
      seen.add(command.commandId);
      if (seen.size > 512) seen.delete(seen.values().next().value as string);
      if (command.cooldownMs) remember(cooldown, command.asset.assetId, now + command.cooldownMs);
      return decision("ready", cancellations);
    },
    release: id => { active.delete(id); },
    setFlags: value => { flags = { ...value }; },
    setMuted: value => { muted = value; },
    setVolume(bus, volume) {
      if (!isGameAudioBus(bus) || !Number.isFinite(volume) || volume < 0 || volume > 1) throw new RangeError("Invalid bus volume");
      volumes[bus] = volume;
    },
    snapshot: () => Object.freeze({ muted, activeVoices: active.size, volumes: Object.freeze({ ...volumes }) }),
  };
}

/** Whitelist telemetry fields; never spread commands containing private metadata. */
export function createAudioTelemetry(command: PlayGameAudioCommand, status: GameAudioPolicyStatus): Readonly<{ commandId: string; assetId: string; category: GameAudioCategory; status: GameAudioPolicyStatus }> {
  return Object.freeze({ commandId: command.commandId, assetId: command.asset.assetId, category: command.category, status });
}
