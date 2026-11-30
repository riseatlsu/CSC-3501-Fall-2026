import {
  clamp01,
  loadAudioPrefs,
  persistAudioPrefs,
  voiceClipUrl,
  type AudioPrefs,
} from './audio.ts'

export type VoiceMode = 'queue' | 'interrupt'

const CHORD_SECONDS = 9.5
const CHORD_ATTACK = 3.2
const CHORD_RELEASE = 4.8
const MUSIC_LEVEL = 0.55

const CHORDS: readonly (readonly number[])[] = [
  [45, 52, 57, 60, 64, 71],
  [41, 48, 53, 57, 60, 64],
  [48, 55, 59, 64, 67],
  [43, 50, 55, 59, 62, 64],
]

const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)

let snapshot: AudioPrefs = loadAudioPrefs()
const listeners = new Set<() => void>()

let context: AudioContext | null = null
let masterBus: GainNode | null = null
let musicGain: GainNode | null = null
let duckGain: GainNode | null = null
let reverbSend: GainNode | null = null
let filterLfo: GainNode | null = null
let scheduler: number | null = null
let musicStarted = false
let chordIndex = 0
let nextChordAt = 0

interface ActiveVoice {
  el: HTMLAudioElement
}

let activeVoice: ActiveVoice | null = null
const voiceQueue: string[] = []

const missingClips = new Set<string>()
const lastCueAt = new Map<string, number>()
const benchCueAt = new Map<BenchCue, number>()


function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < length; index += 1) {
    data[index] = Math.random() * 2 - 1
  }
  return buffer
}

function impulseResponse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let index = 0; index < length; index += 1) {
      const envelope = (1 - index / length) ** decay
      data[index] = (Math.random() * 2 - 1) * envelope
    }
  }
  return buffer
}

function buildGraph(ctx: AudioContext): void {
  const master = ctx.createGain()
  master.gain.value = snapshot.muted ? 0 : 1
  master.connect(ctx.destination)

  const duck = ctx.createGain()
  duck.gain.value = 1
  duck.connect(master)

  const music = ctx.createGain()
  music.gain.value = snapshot.muted ? 0 : snapshot.music * MUSIC_LEVEL
  music.connect(duck)

  const convolver = ctx.createConvolver()
  convolver.buffer = impulseResponse(ctx, 3.6, 2.4)
  const wet = ctx.createGain()
  wet.gain.value = 0.38
  convolver.connect(wet)
  wet.connect(duck)

  const send = ctx.createGain()
  send.gain.value = 1
  send.connect(convolver)

  masterBus = master
  duckGain = duck
  musicGain = music
  reverbSend = send

  const air = ctx.createBufferSource()
  air.buffer = noiseBuffer(ctx, 4)
  air.loop = true
  const airFilter = ctx.createBiquadFilter()
  airFilter.type = 'bandpass'
  airFilter.frequency.value = 1200
  airFilter.Q.value = 0.35
  const airGain = ctx.createGain()
  airGain.gain.value = 0.0045
  air.connect(airFilter)
  airFilter.connect(airGain)
  airGain.connect(music)
  air.start()

  const pedal = ctx.createOscillator()
  pedal.type = 'sine'
  pedal.frequency.value = 55
  const pedalGain = ctx.createGain()
  pedalGain.gain.setValueAtTime(0.0001, ctx.currentTime)
  pedalGain.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 14)
  pedal.connect(pedalGain)
  pedalGain.connect(music)
  pedal.start()

  const sweep = ctx.createOscillator()
  sweep.type = 'sine'
  sweep.frequency.value = 0.021
  const sweepDepth = ctx.createGain()
  sweepDepth.gain.value = 380
  sweep.connect(sweepDepth)
  sweep.start()
  filterLfo = sweepDepth
}

function scheduleChord(notes: readonly number[], requestedAt: number): void {
  const ctx = context
  if (!ctx || !musicGain || !reverbSend) return

  const at = Math.max(requestedAt, ctx.currentTime + 0.05)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 1000
  filter.Q.value = 0.2
  filter.connect(musicGain)
  filter.connect(reverbSend)
  if (filterLfo) filterLfo.connect(filter.frequency)

  const layers: ReadonlyArray<readonly [OscillatorType, number, number]> = [
    ['triangle', -7, 1],
    ['sine', 8, 0.5],
  ]

  let remaining = notes.length * layers.length

  notes.forEach((midi, index) => {
    const peak = (index === 0 ? 0.07 : 0.045) / Math.sqrt(index + 1)
    for (const [type, detune, trim] of layers) {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.value = midiToHz(midi)
      osc.detune.value = detune

      const level = Math.max(0.0004, peak * trim)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, at)
      env.gain.exponentialRampToValueAtTime(level, at + CHORD_ATTACK)
      env.gain.setValueAtTime(level, at + CHORD_SECONDS)
      env.gain.exponentialRampToValueAtTime(0.0001, at + CHORD_SECONDS + CHORD_RELEASE)

      osc.connect(env)
      env.connect(filter)
      osc.start(at)
      osc.stop(at + CHORD_SECONDS + CHORD_RELEASE + 0.1)
      osc.onended = () => {
        osc.disconnect()
        env.disconnect()
        remaining -= 1
        if (remaining <= 0) filter.disconnect()
      }
    }
  })
}

function scheduleChords(): void {
  const ctx = context
  if (!ctx) return
  if (nextChordAt < ctx.currentTime) nextChordAt = ctx.currentTime + 0.2

  const horizon = ctx.currentTime + 14
  let guard = 0
  while (nextChordAt < horizon && guard < 4) {
    scheduleChord(CHORDS[chordIndex % CHORDS.length], nextChordAt)
    chordIndex += 1
    nextChordAt += CHORD_SECONDS
    guard += 1
  }
}

function startMusic(): void {
  const ctx = context
  if (!ctx || musicStarted) return
  musicStarted = true
  nextChordAt = ctx.currentTime + 0.3
  scheduleChords()
  scheduler = window.setInterval(scheduleChords, 3000)
}

function setDucked(on: boolean): void {
  const ctx = context
  if (!ctx || !duckGain) return
  duckGain.gain.setTargetAtTime(on ? 0.4 : 1, ctx.currentTime, 0.16)
}

function syncDuck(): void {
  setDucked(Boolean(activeVoice))
}


function pumpVoice(): void {
  if (!context || activeVoice || snapshot.muted || snapshot.voice <= 0) return

  while (voiceQueue.length > 0) {
    const key = voiceQueue.shift() as string
    if (missingClips.has(key)) continue

    const el = new Audio(voiceClipUrl(key))
    el.preload = 'auto'
    el.volume = snapshot.voice
    activeVoice = { el }
    syncDuck()

    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      if (activeVoice?.el !== el) return
      activeVoice = null
      syncDuck()
      pumpVoice()
    }

    el.addEventListener('ended', finish, { once: true })
    el.addEventListener(
      'error',
      () => {
        missingClips.add(key)
        finish()
      },
      { once: true },
    )

    void el.play().catch(() => {
      missingClips.add(key)
      finish()
    })
    return
  }

  syncDuck()
}

export function playVoiceCue(key: string, mode: VoiceMode = 'queue'): void {
  if (typeof window === 'undefined' || snapshot.muted || snapshot.voice <= 0) return
  if (!context) return

  const now = Date.now()
  const previous = lastCueAt.get(key) ?? 0
  if (now - previous < 800) return
  lastCueAt.set(key, now)

  if (context.state === 'suspended') void context.resume()

  if (mode === 'interrupt') {
    voiceQueue.length = 0
    if (activeVoice) {
      activeVoice.el.pause()
      activeVoice = null
      syncDuck()
    }
  }

  voiceQueue.push(key)
  pumpVoice()
}

export function stopVoice(): void {
  voiceQueue.length = 0
  if (activeVoice) {
    activeVoice.el.pause()
    activeVoice = null
  }
  syncDuck()
}


export type BenchCue = 'place' | 'remove' | 'snap' | 'tick' | 'switch' | 'fault' | 'relay'

const BENCH_CUES: Record<
  BenchCue,
  { type: OscillatorType; from: number; to: number; seconds: number; level: number }
> = {
  place: { type: 'triangle', from: 300, to: 170, seconds: 0.09, level: 0.05 },
  remove: { type: 'triangle', from: 170, to: 85, seconds: 0.08, level: 0.04 },
  snap: { type: 'square', from: 640, to: 420, seconds: 0.05, level: 0.025 },
  tick: { type: 'square', from: 1100, to: 1100, seconds: 0.028, level: 0.02 },
  switch: { type: 'triangle', from: 420, to: 300, seconds: 0.06, level: 0.035 },
  fault: { type: 'square', from: 120, to: 70, seconds: 0.1, level: 0.04 },
  relay: { type: 'square', from: 220, to: 120, seconds: 0.07, level: 0.045 },
}

export function playBenchCue(cue: BenchCue): void {
  if (typeof window === 'undefined' || snapshot.muted) return
  const ctx = context
  const bus = masterBus
  if (!ctx || !bus) return
  if (ctx.state !== 'running') {
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => playBenchCue(cue)).catch(() => {})
    }
    return
  }

  const now = Date.now()
  if (now - (benchCueAt.get(cue) ?? 0) < 40) return
  benchCueAt.set(cue, now)

  const spec = BENCH_CUES[cue]
  const at = ctx.currentTime + 0.005
  const osc = ctx.createOscillator()
  const env = ctx.createGain()

  osc.type = spec.type
  osc.frequency.setValueAtTime(spec.from, at)
  if (spec.to !== spec.from) {
    osc.frequency.exponentialRampToValueAtTime(spec.to, at + spec.seconds)
  }

  env.gain.setValueAtTime(0.0001, at)
  env.gain.exponentialRampToValueAtTime(spec.level, at + 0.008)
  env.gain.exponentialRampToValueAtTime(0.0001, at + spec.seconds)

  osc.connect(env)
  env.connect(bus)
  if (reverbSend) env.connect(reverbSend)
  osc.start(at)
  osc.stop(at + spec.seconds + 0.03)
  osc.onended = () => {
    osc.disconnect()
    env.disconnect()
  }
}

export function getAudioSnapshot(): AudioPrefs {
  return snapshot
}

export function subscribeAudio(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function applyPrefs(): void {
  const ctx = context
  if (!ctx) return

  const now = ctx.currentTime
  if (masterBus) masterBus.gain.setTargetAtTime(snapshot.muted ? 0 : 1, now, 0.08)
  if (musicGain) {
    musicGain.gain.setTargetAtTime(snapshot.muted ? 0 : snapshot.music * MUSIC_LEVEL, now, 0.12)
  }
  if (activeVoice) activeVoice.el.volume = snapshot.muted ? 0 : snapshot.voice

  if (snapshot.muted || snapshot.voice <= 0) stopVoice()
}

export function setAudioPrefs(
  patch: Partial<Pick<AudioPrefs, 'muted' | 'music' | 'voice'>>,
): void {
  snapshot = {
    version: 1,
    muted: patch.muted ?? snapshot.muted,
    music: clamp01(patch.music ?? snapshot.music, snapshot.music),
    voice: clamp01(patch.voice ?? snapshot.voice, snapshot.voice),
  }
  persistAudioPrefs(snapshot)
  applyPrefs()
  for (const listener of listeners) listener()
}

export function unlockAudio(): void {
  if (typeof window === 'undefined') return

  if (!context) {
    try {
      context = new AudioContext()
    } catch {
      return
    }
    buildGraph(context)
  }
  if (context.state === 'suspended') void context.resume()
  startMusic()
  pumpVoice()
}

function handleVisibilityChange(): void {
  if (document.visibilityState === 'hidden') stopVoice()
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', handleVisibilityChange)
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    if (scheduler !== null) window.clearInterval(scheduler)
    scheduler = null
    if (activeVoice) activeVoice.el.pause()
    activeVoice = null
    voiceQueue.length = 0
    if (context) void context.close()
    context = null
    masterBus = null
    musicGain = null
    duckGain = null
    reverbSend = null
    filterLfo = null
    musicStarted = false
    chordIndex = 0
    nextChordAt = 0
  })
}
