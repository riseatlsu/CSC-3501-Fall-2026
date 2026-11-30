import type { StorageLike } from './library.ts'

export interface AudioPrefs {
  version: 1
  muted: boolean
  music: number
  voice: number
}

export const AUDIO_KEY = 'csc3501.audio.v1'

export const DEFAULT_AUDIO: AudioPrefs = {
  version: 1,
  muted: false,
  music: 0.5,
  voice: 0.9,
}

export function clamp01(value: number, fallback = 0): number {
  if (!Number.isFinite(value)) return fallback
  if (value < 0) return 0
  if (value > 1) return 1
  return value
}

function emptyPrefs(): AudioPrefs {
  return { ...DEFAULT_AUDIO }
}

export function parseAudioPrefs(raw: string | null): AudioPrefs {
  if (!raw) return emptyPrefs()

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return emptyPrefs()
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return emptyPrefs()

  const record = parsed as Record<string, unknown>
  if (record.version !== 1) return emptyPrefs()

  return {
    version: 1,
    muted: record.muted === true,
    music:
      typeof record.music === 'number'
        ? clamp01(record.music, DEFAULT_AUDIO.music)
        : DEFAULT_AUDIO.music,
    voice:
      typeof record.voice === 'number'
        ? clamp01(record.voice, DEFAULT_AUDIO.voice)
        : DEFAULT_AUDIO.voice,
  }
}

function defaultStorage(): StorageLike | undefined {
  try {
    const storage = globalThis.localStorage as StorageLike | undefined
    return storage &&
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function'
      ? storage
      : undefined
  } catch {
    return undefined
  }
}

export function loadAudioPrefs(storage: StorageLike | undefined = defaultStorage()): AudioPrefs {
  if (!storage) return emptyPrefs()
  try {
    return parseAudioPrefs(storage.getItem(AUDIO_KEY))
  } catch {
    return emptyPrefs()
  }
}

export function persistAudioPrefs(
  prefs: AudioPrefs,
  storage: StorageLike | undefined = defaultStorage(),
): void {
  if (!storage) return
  try {
    storage.setItem(AUDIO_KEY, JSON.stringify(prefs))
  } catch {}
}

export function voiceFileName(cueKey: string): string {
  const slug = cueKey
    .trim()
    .toLowerCase()
    .replace(/:/g, '-')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'cue'}.mp3`
}

function basePath(): string {
  try {
    const base = import.meta.env?.BASE_URL
    if (typeof base === 'string' && base.length > 0) {
      return base.endsWith('/') ? base : `${base}/`
    }
  } catch {
  }
  return '/'
}

export function voiceAssetUrl(fileName: string): string {
  return `${basePath()}audio/voice/${fileName}`
}

export function voiceClipUrl(cueKey: string): string {
  return voiceAssetUrl(voiceFileName(cueKey))
}

export function endingCues(endingId: string): [string, string] {
  return [`${endingId}:body`, `${endingId}:final`]
}
