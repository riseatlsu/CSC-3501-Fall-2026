import { useState, useSyncExternalStore } from 'react'
import {
  getAudioSnapshot,
  setAudioPrefs,
  subscribeAudio,
  unlockAudio,
} from '../../game/audioEngine.ts'
import { DEFAULT_AUDIO } from '../../game/audio.ts'
import { SHIP_INTELLIGENCE, SHIP_NAME, SHIP_SYSTEMS } from '../../game/ship.ts'

interface BootOverlayProps {
  onBegin: () => void
  onOpenManual: () => void
  onPlayOpening: () => void
  showManualCue: boolean
}

const BOOT_LINES = [
  ['01', 'crew registry', 'EMPTY'],
  ['02', 'reactor', 'COLD'],
  ['03', 'main systems', `0 / ${SHIP_SYSTEMS.length}`],
  ['04', 'repair authority', 'GRANTED'],
] as const

export default function BootOverlay({
  onBegin,
  onOpenManual,
  onPlayOpening,
  showManualCue,
}: BootOverlayProps) {
  const [exiting, setExiting] = useState(false)
  const audio = useSyncExternalStore(subscribeAudio, getAudioSnapshot, getAudioSnapshot)
  const audioOff = audio.muted || audio.voice === 0
  const audioStatus = audio.muted ? 'Muted' : audio.voice === 0 ? 'Voice off' : 'Audio on'

  const toggleAudio = () => {
    unlockAudio()
    if (audioOff) {
      setAudioPrefs({
        muted: false,
        ...(audio.voice === 0 ? { voice: DEFAULT_AUDIO.voice } : {}),
      })
      return
    }
    setAudioPrefs({ muted: true })
  }

  const handleBegin = () => {
    if (exiting) return

    const reducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      onBegin()
      return
    }

    setExiting(true)
    window.setTimeout(onBegin, 480)
  }

  return (
    <div className={`modal-scrim boot-scrim ${exiting ? 'is-exiting' : ''}`} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="boot-title"
        aria-busy={exiting}
        className="modal-card boot-card mission-panel"
      >
        <p className="hud-label">Emergency relay // cold boot</p>
        <h2 id="boot-title">{SHIP_NAME}</h2>

        <div className="boot-log">
          {BOOT_LINES.map(([index, label, value], lineIndex) => (
            <p key={label} className={`boot-line ${lineIndex === BOOT_LINES.length - 1 ? 'is-good' : ''}`}>
              <span>{index}</span>
              <span>{label}</span>
              <strong>{value}</strong>
            </p>
          ))}
        </div>

        <div className="mira-boot">
          <span className="mira-sigil" aria-hidden="true">
            M
          </span>
          <div>
            <p className="mira-boot-name">{SHIP_INTELLIGENCE}</p>
            <p className="mira-boot-role">Ship intelligence // 412 days awake</p>
          </div>
          <button
            type="button"
            className="mira-boot-live mira-boot-audio"
            onClick={onPlayOpening}
            disabled={exiting}
            aria-label="Play MIRA opening transmission"
            title="Play opening transmission"
          >
            <i aria-hidden="true" />
            Play transmission
          </button>
        </div>

        <div className="mira-quote">
          <p>
            <strong>{SHIP_INTELLIGENCE}:</strong> “You&apos;re awake. Good. The ship isn&apos;t.”
          </p>
          <p className="mt-2">
            <strong>{SHIP_INTELLIGENCE}:</strong> “{SHIP_SYSTEMS.length} systems are dark. Open Life
            Support from the deck plan. Each deck runs a short chain of panel and firmware procedures.”
          </p>
          <p className="mt-2">
            <strong>{SHIP_INTELLIGENCE}:</strong> “I kept the lights on. That was the easy part.”
          </p>
        </div>

        <div className={`boot-audio-state${audioOff ? ' is-off' : ''}`}>
          <span className="boot-audio-led" aria-hidden="true" />
          <span>{audioStatus}</span>
          <span className="boot-audio-volume">Voice {Math.round(audio.voice * 100)}%</span>
          <button
            type="button"
            className="boot-audio-toggle"
            aria-pressed={audio.muted}
            onClick={toggleAudio}
          >
            {audioOff ? 'Restore audio' : 'Mute'}
          </button>
        </div>

        <button
          type="button"
          autoFocus
          disabled={exiting}
          className="btn btn-live mt-4 w-full"
          onClick={handleBegin}
        >
          {exiting ? 'HANDING OFF // DECK CONTROL' : 'BEGIN REPAIR'}
        </button>
        <button type="button" className="boot-manual" onClick={onOpenManual} disabled={exiting}>
          <span>Field manual</span>
          <span>Code &amp; circuit reference</span>
          {showManualCue && <strong>New</strong>}
        </button>
      </div>
    </div>
  )
}
