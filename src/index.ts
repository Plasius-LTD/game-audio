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
  readonly system?: { readonly cueClass: GameAudioSystemCueClass };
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
  /** Basic distance gain remains applicable when obstacle filtering is disabled. */
  readonly distanceGain?: number;
  /** Zero is a point source; one is a fully diffuse presentation hint. */
  readonly spread?: number;
  /** Wet-send hint; the host owns any trusted room impulse response. */
  readonly reverbSend?: number;
}

export interface StopGameAudioCommand extends GameAudioCommandBase {
  readonly type: "stop";
  readonly targetCommandId?: string;
  readonly bus?: GameAudioBus;
  readonly fadeSeconds?: number;
}

/** Global transport commands; adapters own device/context operations. */
export interface TransportGameAudioCommand extends GameAudioCommandBase { readonly type: "pause" | "resume"; }
/** Update one bus without replacing other preferences. */
export interface UpdateGameAudioBusCommand extends GameAudioCommandBase { readonly type: "update-bus"; readonly bus: GameAudioBus; readonly volume: number; }
/** Host-authored preference state with a stable delivery identity. */
export interface GameAudioPreferenceSnapshot {
  readonly snapshotId: string;
  readonly muted?: boolean;
  readonly paused?: boolean;
  readonly volumes?: Readonly<Partial<Record<GameAudioBus, number>>>;
}
/** Apply a named, atomically validated preference snapshot. */
export interface UpdateGameAudioSnapshotCommand extends GameAudioCommandBase { readonly type: "update-snapshot"; readonly snapshot: GameAudioPreferenceSnapshot; }
/** Portable state commands; resource effects belong to adapters. */
export type GameAudioMixerCommand = TransportGameAudioCommand | UpdateGameAudioBusCommand | UpdateGameAudioSnapshotCommand;
export type GameAudioCommand = PlayGameAudioCommand | StopGameAudioCommand | GameAudioMixerCommand;

/** An authored layer set; adapters preserve unchanged layers across state updates. */
export interface GameAudioMusicLayer {
  readonly layerId: string;
  readonly asset: GameAudioAssetRef;
  readonly bus?: "music" | "ambient";
  readonly gain?: number;
  readonly loop?: boolean;
  readonly offsetSeconds?: number;
}
/** At most eight authored score/ambience layers per state. */
export interface GameAudioMusicState {
  readonly stateId: string;
  readonly regionId?: string;
  readonly transitionSeconds?: number;
  readonly layers: readonly GameAudioMusicLayer[];
}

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
  readonly paused?: boolean;
  readonly snapshotId?: string;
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
export function createGameAudioPolicy(options: { flags: GameAudioFlags; maximumVoices?: number; maximumVoicesByBus?: Readonly<Partial<Record<GameAudioBus, number>>>; muted?: boolean }): GameAudioPolicy {
  const maximum = options.maximumVoices ?? 32;
  if (!Number.isInteger(maximum) || maximum < 1 || maximum > 256) throw new RangeError("Invalid voice limit");
  const limits = { ...options.maximumVoicesByBus };
  for (const [bus, limit] of Object.entries(limits)) {
    if (!isGameAudioBus(bus) || !Number.isInteger(limit) || limit < 1 || limit > maximum) throw new RangeError("Invalid bus voice limit");
  }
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
      if (!validCommandBase(command) || !validAsset(command.asset)) return { status: "invalid", bus: "sfx", volume: 0, cancelCommandIds: [] };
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
        : command.category === "music" || command.category === "ambient" ? "music" : command.category === "system" || command.category === "ui" ? "systemSounds" : "foundation";
      if (flags.foundation !== true || flags[feature] !== true) return decision("disabled");
      if (muted || volume === 0) return decision("muted");
      if (command.deadlineEpochMs !== undefined && command.deadlineEpochMs <= now) return decision("expired");
      if (active.has(command.commandId) || seen.has(command.commandId)
        || (command.transitionId && [...active.values()].some(value => value.transitionId === command.transitionId))) return decision("duplicate");
      const speech = [...active.values()].filter(value => value.category === "tts" || value.category === "dialogue");
      const isSpeech = command.category === "tts" || command.category === "dialogue";
      if (isSpeech && speech.length && command.speech?.interrupt !== "replace") return decision(command.speech?.interrupt === "drop" ? "limited" : "deferred");
      const cancellations = isSpeech && command.speech?.interrupt === "replace" ? speech.map(value => value.commandId) : [];
      const remaining = () => [...active.values()].filter(value => !cancellations.includes(value.commandId));
      const full = () => remaining().length >= maximum || remaining().filter(value => (value.bus ?? getDefaultGameAudioBus(value.category)) === bus).length >= (limits[bus] ?? maximum);
      const candidates = remaining().filter(value => priorityRank[value.priority] < priorityRank[command.priority])
        .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
      while (full()) {
        const busFull = remaining().filter(value => (value.bus ?? getDefaultGameAudioBus(value.category)) === bus).length >= (limits[bus] ?? maximum);
        const index = candidates.findIndex(value => !busFull || (value.bus ?? getDefaultGameAudioBus(value.category)) === bus);
        if (index < 0) return decision("limited");
        cancellations.push(candidates.splice(index, 1)[0]!.commandId);
      }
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

const priorityRank: Record<GameAudioPriority, number> = { background: 0, normal: 1, important: 2, critical: 3 };
const identifier = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,127}$/iu.test(value);
const unitVolume = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
function validCommandBase(value: unknown): value is GameAudioCommandBase {
  return record(value) && identifier(value.commandId) && value.commandId.length <= 100
    && GAME_AUDIO_CATEGORIES.includes(value.category as GameAudioCategory)
    && Object.hasOwn(priorityRank, value.priority as string) && Number.isFinite(value.issuedAtEpochMs)
    && (value.deadlineEpochMs === undefined || Number.isFinite(value.deadlineEpochMs));
}
function validAsset(value: unknown): value is GameAudioAssetRef {
  return record(value) && typeof value.assetId === "string" && value.assetId.length > 0 && value.assetId.length <= 256
    && ["buffer", "stream", "tts", "music-stem", "system"].includes(value.kind as string)
    && (value.uri === undefined || typeof value.uri === "string" && value.uri.length > 0 && value.uri.length <= 4096);
}
function validVolumes(value: unknown): value is Partial<Record<GameAudioBus, number>> {
  return record(value) && Object.entries(value).length <= GAME_AUDIO_BUSES.length
    && Object.entries(value).every(([bus, volume]) => isGameAudioBus(bus) && unitVolume(volume));
}

/** Pure, atomic preference updates. Hosts enforce flags/deadlines before applying resources. */
export function reduceGameAudioMixerSnapshot(previous: GameAudioMixerSnapshot, command: GameAudioMixerCommand): GameAudioMixerSnapshot {
  if (!record(previous) || typeof previous.muted !== "boolean" || !Number.isInteger(previous.activeVoices) || previous.activeVoices < 0
    || previous.activeVoices > 256 || (previous.paused !== undefined && typeof previous.paused !== "boolean")
    || (previous.snapshotId !== undefined && !identifier(previous.snapshotId))
    || !validVolumes(previous.volumes) || !validCommandBase(command)) throw new RangeError("Invalid mixer input");
  let muted = previous.muted, paused = previous.paused ?? false, snapshotId = previous.snapshotId;
  const volumes = { ...previous.volumes };
  if (command.type === "pause" || command.type === "resume") paused = command.type === "pause";
  else if (command.type === "update-bus") {
    if (!isGameAudioBus(command.bus) || !unitVolume(command.volume)) throw new RangeError("Invalid bus update");
    volumes[command.bus] = command.volume;
  } else if (command.type === "update-snapshot") {
    const value = command.snapshot;
    if (!record(value) || !identifier(value.snapshotId) || (value.muted !== undefined && typeof value.muted !== "boolean")
      || (value.paused !== undefined && typeof value.paused !== "boolean") || (value.volumes !== undefined && !validVolumes(value.volumes))) throw new RangeError("Invalid preference snapshot");
    if (snapshotId === value.snapshotId) return previous;
    muted = value.muted ?? muted; paused = value.paused ?? paused; snapshotId = value.snapshotId;
    Object.assign(volumes, value.volumes);
  } else throw new RangeError("Unsupported mixer command");
  return Object.freeze({ ...previous, muted, paused, ...(snapshotId ? { snapshotId } : {}), volumes: Object.freeze(volumes) });
}

/** Validate authored music state before adapters mutate or load any layer. */
export function validateGameAudioMusicState(value: unknown): value is GameAudioMusicState {
  if (!record(value) || !identifier(value.stateId) || (value.regionId !== undefined && !identifier(value.regionId))
    || (value.transitionSeconds !== undefined && (typeof value.transitionSeconds !== "number" || !Number.isFinite(value.transitionSeconds) || value.transitionSeconds < 0 || value.transitionSeconds > 10))
    || !Array.isArray(value.layers) || value.layers.length > 8) return false;
  const seen = new Set<string>();
  return value.layers.every((layer: unknown) => {
    if (!record(layer) || !identifier(layer.layerId) || seen.has(layer.layerId) || !validAsset(layer.asset)
      || (layer.bus !== undefined && layer.bus !== "music" && layer.bus !== "ambient")
      || (layer.gain !== undefined && !unitVolume(layer.gain)) || (layer.loop !== undefined && typeof layer.loop !== "boolean")
      || (layer.offsetSeconds !== undefined && (typeof layer.offsetSeconds !== "number" || !Number.isFinite(layer.offsetSeconds) || layer.offsetSeconds < 0 || layer.offsetSeconds > 86_400))) return false;
    seen.add(layer.layerId); return true;
  });
}

/** Shared priority policy: warnings and critical effects are never masked by ducking. */
export function getGameAudioDuckingGain(target: { bus: GameAudioBus; priority: GameAudioPriority }, active: readonly PlayGameAudioCommand[]): number {
  if (target.bus === "system" || target.priority === "critical") return 1;
  const duck = active.slice(0, 256).some(command => command.category === "tts" || command.category === "dialogue"
    || command.priority === "critical" && (command.category === "system" || command.category === "ui" || command.category === "sfx"));
  return !duck ? 1 : target.bus === "music" || target.bus === "ambient" ? 0.25 : target.bus === "sfx" ? 0.5 : 1;
}

/** Hosts can apply this preset through existing category-volume controls. */
export const GAME_AUDIO_REDUCED_INTENSITY_VOLUMES = Object.freeze({ master: 0.8, tts: 0.8, dialogue: 0.8, sfx: 0.35, ambient: 0.35, music: 0.35, system: 0.5, diagnostic: 0.25 });

/** Stable classes for System/UI and Player System presentation cues. */
export const GAME_AUDIO_SYSTEM_CUE_CLASSES = Object.freeze(["notification", "warning", "invalid-action", "cooldown", "achievement", "diagnostic", "player-system"] as const);
export type GameAudioSystemCueClass = (typeof GAME_AUDIO_SYSTEM_CUE_CLASSES)[number];
/** Every cue requires a non-audio fallback; the host owns world truth and localization. */
export type GameAudioSystemCueInput = Omit<GameAudioCommandBase, "category" | "priority"> & {
  readonly cueClass: GameAudioSystemCueClass; readonly asset: GameAudioAssetRef; readonly fallback: GameAudioFallback;
  readonly priority?: GameAudioPriority; readonly cooldownMs?: number;
};
const systemCooldowns: Record<GameAudioSystemCueClass, number> = { notification: 500, warning: 1000, "invalid-action": 250, cooldown: 500, achievement: 1000, diagnostic: 1000, "player-system": 500 };
function validFallback(value: unknown): value is GameAudioFallback {
  if (!record(value) || (value.caption !== undefined && (typeof value.caption !== "string" || !value.caption.length || value.caption.length > 2000))
    || (value.visualStateId !== undefined && !identifier(value.visualStateId))
    || (value.persistentNotificationId !== undefined && !identifier(value.persistentNotificationId))
    || (value.hapticPattern !== undefined && (!Array.isArray(value.hapticPattern) || !value.hapticPattern.length || value.hapticPattern.length > 32
      || !value.hapticPattern.every(duration => typeof duration === "number" && Number.isFinite(duration) && duration >= 0 && duration <= 1000)))) return false;
  return value.caption !== undefined || value.visualStateId !== undefined || value.persistentNotificationId !== undefined || value.hapticPattern !== undefined;
}
/** Build a conservative one-shot cue with priority, cooldown and mandatory fallback metadata. */
export function createGameAudioSystemCue(input: GameAudioSystemCueInput): PlayGameAudioCommand {
  if (!record(input) || !GAME_AUDIO_SYSTEM_CUE_CLASSES.includes(input.cueClass) || !validAsset(input.asset) || !validFallback(input.fallback)) throw new RangeError("Invalid System cue");
  const cooldownMs = input.cooldownMs ?? systemCooldowns[input.cueClass];
  const command: PlayGameAudioCommand = {
    type: "play", commandId: input.commandId, issuedAtEpochMs: input.issuedAtEpochMs,
    ...(input.deadlineEpochMs === undefined ? {} : { deadlineEpochMs: input.deadlineEpochMs }),
    category: "system", bus: "system", priority: input.priority ?? (input.cueClass === "warning" ? "critical" : "normal"),
    asset: input.asset, fallback: input.fallback, cooldownMs, gain: 0.5, system: Object.freeze({ cueClass: input.cueClass }),
  };
  if (!validCommandBase(command) || !Number.isFinite(cooldownMs) || cooldownMs < 0 || cooldownMs > 60_000) throw new RangeError("Invalid System cue policy");
  return Object.freeze(command);
}

/** Bounded reason codes, never provider exception messages. */
export type GameAudioTelemetryReason = "feature-disabled" | "master-muted" | "category-muted" | "deadline-expired" | "asset-unavailable" | "speech-deferred" | "interrupted" | "voice-limited" | "cooldown" | "played";
/** Content-free event envelope. Speech identifiers require explicit opt-in. */
export interface GameAudioTelemetry {
  readonly commandId: string; readonly assetId: string; readonly category: GameAudioCategory; readonly status: GameAudioPolicyStatus;
  readonly utteranceId?: string; readonly voiceProfileId?: string; readonly language?: string; readonly reasonCode?: GameAudioTelemetryReason;
}
/** Whitelist telemetry fields; never spread commands containing private metadata. */
export function createAudioTelemetry(command: PlayGameAudioCommand, status: GameAudioPolicyStatus,
  options: { includeSpeechMetadata?: boolean; reasonCode?: GameAudioTelemetryReason } = {}): Readonly<GameAudioTelemetry> {
  const event: { -readonly [K in keyof GameAudioTelemetry]: GameAudioTelemetry[K] } = {
    commandId: identifier(command.commandId) ? command.commandId : "redacted", assetId: identifier(command.asset.assetId) ? command.asset.assetId : "redacted",
    category: GAME_AUDIO_CATEGORIES.includes(command.category) ? command.category : "diagnostic",
    status: ["ready", "disabled", "muted", "expired", "duplicate", "limited", "cooldown", "deferred", "invalid"].includes(status) ? status : "invalid",
  };
  if (options.includeSpeechMetadata === true) {
    if (identifier(command.speech?.utteranceId)) event.utteranceId = command.speech.utteranceId;
    if (identifier(command.speech?.voiceProfileId)) event.voiceProfileId = command.speech.voiceProfileId;
    if (typeof command.speech?.language === "string" && command.speech.language.length <= 35 && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(command.speech.language)) event.language = command.speech.language;
  }
  if (["feature-disabled", "master-muted", "category-muted", "deadline-expired", "asset-unavailable", "speech-deferred", "interrupted", "voice-limited", "cooldown", "played"].includes(options.reasonCode ?? "")) event.reasonCode = options.reasonCode;
  return Object.freeze(event);
}

export * from "./ground-contact.js";
export * from "./ground-contact-pcm.js";
