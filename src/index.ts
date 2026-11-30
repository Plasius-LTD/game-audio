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

/** Right-handed world coordinates with +Y up and the ground in the XZ plane. */
export type GameAudioVector3 = readonly [number, number, number];

/** Portable playback intent. Omitted settings use the runtime's documented defaults. */
export interface GameAudioPlaybackOptions {
  /** Linear amplitude in [0, 1]. */
  readonly volume?: number;
  readonly loop?: boolean;
  readonly loopStartSeconds?: number;
  /** When supplied, must be greater than loopStartSeconds (which defaults to zero). */
  readonly loopEndSeconds?: number;
  readonly offsetSeconds?: number;
  /** Playback speed multiplier in [0.25, 4]. */
  readonly playbackRate?: number;
  readonly fadeInSeconds?: number;
  /** Relative audio-clock delay after asset readiness, bounded to 60 seconds. */
  readonly startDelaySeconds?: number;
  /** Optional amount of source content to play, in seconds. */
  readonly durationSeconds?: number;
  /** Authored send to a shared room impulse response, in [0, 1]. */
  readonly reverbSend?: number;
}

/** A world-space emitter. The host adapter explicitly converts world units to metres. */
export interface GameAudioEmitter {
  readonly emitterId?: string;
  readonly position: GameAudioVector3;
  /** Non-zero direction; the runtime normalizes it before use. */
  readonly orientation?: GameAudioVector3;
  readonly refDistanceMeters?: number;
  readonly maxDistanceMeters?: number;
  readonly rolloffFactor?: number;
  readonly coneInnerAngle?: number;
  readonly coneOuterAngle?: number;
  readonly coneOuterGain?: number;
  /** Whether this emitter should participate in collision-world occlusion queries. */
  readonly occlusion?: boolean;
}

/** An audio asset reference; TTS refers to generated audio, not text or a provider request. */
export interface GameAudioAssetRef {
  readonly assetId: string;
  readonly kind: "buffer" | "stream" | "tts" | "music-stem" | "system";
  readonly uri?: string;
  readonly contentHash?: string;
  readonly mimeType?: string;
  readonly durationSeconds?: number;
  readonly channels?: number;
  readonly sampleRateHz?: number;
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
  readonly playback?: GameAudioPlaybackOptions;
  readonly spatial?: GameAudioEmitter;
  /** User-facing alternative to sound. Never include captions in telemetry by default. */
  readonly caption?: string;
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

const priorityRanks: Readonly<Record<GameAudioPriority, number>> = Object.freeze({
  background: 0,
  normal: 1,
  important: 2,
  critical: 3,
});
const identifierPattern = /^[a-z0-9][a-z0-9._-]{0,99}$/i;
const assetKinds = ["buffer", "stream", "tts", "music-stem", "system"] as const;

/** Return stable ordering for admission policy; larger values are more important. */
export function getGameAudioPriorityRank(priority: GameAudioPriority): number {
  return priorityRanks[priority];
}

/**
 * Validate portable command fields without fetching assets or interpreting URI schemes.
 * Unknown fields are tolerated for forward compatibility. This does not clone input;
 * asynchronous consumers should snapshot command data before retaining it.
 */
export function isGameAudioCommand(value: unknown): value is GameAudioCommand {
  if (!isRecord(value)
    || (value.type !== "play" && value.type !== "stop")
    || !isIdentifier(value.commandId)
    || !GAME_AUDIO_CATEGORIES.some((category) => category === value.category)
    || typeof value.priority !== "string"
    || !Object.hasOwn(priorityRanks, value.priority)
    || !finiteNumber(value.issuedAtEpochMs)
    || !optionalNumber(value.deadlineEpochMs)
    || (value.bus !== undefined && !GAME_AUDIO_BUSES.some((bus) => bus === value.bus))) {
    return false;
  }
  if (value.type === "stop") {
    return value.targetCommandId === undefined || isIdentifier(value.targetCommandId);
  }
  return validAsset(value.asset)
    && validPlayback(value.playback)
    && validEmitter(value.spatial)
    && (value.caption === undefined || boundedString(value.caption, 4_000, true));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, minimum = -Number.MAX_VALUE, maximum = Number.MAX_VALUE): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum;
}

function optionalNumber(value: unknown, minimum = -Number.MAX_VALUE, maximum = Number.MAX_VALUE): boolean {
  return value === undefined || finiteNumber(value, minimum, maximum);
}

function positiveNumber(value: unknown, maximum = Number.MAX_VALUE): boolean {
  return finiteNumber(value, 0, maximum) && value > 0;
}

function boundedString(value: unknown, maximum: number, allowEmpty = false): value is string {
  return typeof value === "string" && (allowEmpty || value.length > 0) && value.length <= maximum;
}

function isIdentifier(value: unknown): value is string {
  return typeof value === "string" && identifierPattern.test(value);
}

function validAsset(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return isIdentifier(value.assetId)
    && assetKinds.some((kind) => kind === value.kind)
    && (value.uri === undefined || boundedString(value.uri, 2_048))
    && (value.contentHash === undefined || boundedString(value.contentHash, 256))
    && (value.mimeType === undefined || boundedString(value.mimeType, 128))
    && (value.durationSeconds === undefined || positiveNumber(value.durationSeconds, 86_400))
    && (value.channels === undefined || (finiteNumber(value.channels, 1, 32) && Number.isInteger(value.channels)))
    && (value.sampleRateHz === undefined || (finiteNumber(value.sampleRateHz, 8_000, 384_000) && Number.isInteger(value.sampleRateHz)));
}

function validPlayback(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  if (!optionalNumber(value.volume, 0, 1)
    || (value.loop !== undefined && typeof value.loop !== "boolean")
    || !optionalNumber(value.loopStartSeconds, 0, 86_400)
    || !optionalNumber(value.loopEndSeconds, 0, 86_400)
    || !optionalNumber(value.offsetSeconds, 0, 86_400)
    || !optionalNumber(value.playbackRate, 0.25, 4)
    || !optionalNumber(value.fadeInSeconds, 0, 60)
    || !optionalNumber(value.startDelaySeconds, 0, 60)
    || !optionalNumber(value.reverbSend, 0, 1)
    || (value.durationSeconds !== undefined && !positiveNumber(value.durationSeconds, 86_400))) {
    return false;
  }
  const loopStart = typeof value.loopStartSeconds === "number" ? value.loopStartSeconds : 0;
  return value.loopEndSeconds === undefined
    || (typeof value.loopEndSeconds === "number" && value.loopEndSeconds > loopStart);
}

function validVector(value: unknown): value is GameAudioVector3 {
  return Array.isArray(value) && value.length === 3
    && finiteNumber(value[0]) && finiteNumber(value[1]) && finiteNumber(value[2]);
}

function validEmitter(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value) || !validVector(value.position)) return false;
  if ((value.emitterId !== undefined && !isIdentifier(value.emitterId))
    || (value.orientation !== undefined
      && (!validVector(value.orientation) || !value.orientation.some((component) => component !== 0)))
    || (value.refDistanceMeters !== undefined && !positiveNumber(value.refDistanceMeters))
    || (value.maxDistanceMeters !== undefined && !positiveNumber(value.maxDistanceMeters))
    || !optionalNumber(value.rolloffFactor, 0, 10)
    || !optionalNumber(value.coneInnerAngle, 0, 360)
    || !optionalNumber(value.coneOuterAngle, 0, 360)
    || !optionalNumber(value.coneOuterGain, 0, 1)
    || (value.occlusion !== undefined && typeof value.occlusion !== "boolean")) {
    return false;
  }
  if (typeof value.refDistanceMeters === "number" && typeof value.maxDistanceMeters === "number"
    && value.maxDistanceMeters < value.refDistanceMeters) return false;
  return !(typeof value.coneInnerAngle === "number" && typeof value.coneOuterAngle === "number"
    && value.coneOuterAngle < value.coneInnerAngle);
}
