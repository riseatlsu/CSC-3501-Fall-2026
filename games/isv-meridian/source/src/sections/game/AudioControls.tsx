import { useSyncExternalStore } from 'react'
import {
  getAudioSnapshot,
  setAudioPrefs,
  subscribeAudio,
  unlockAudio,
} from '../../game/audioEngine.ts'

export default function AudioControls({ inline = false }: { inline?: boolean }) {
  const prefs = useSyncExternalStore(subscribeAudio, getAudioSnapshot, getAudioSnapshot)

  return (
    <section className={`audio-console${inline ? ' is-inline' : ''}`} aria-label="Audio">
      <button
        type="button"
        className="audio-mute"
        aria-pressed={prefs.muted}
        title={prefs.muted ? 'Unmute game audio' : 'Mute game audio'}
        onClick={() => {
          unlockAudio()
          setAudioPrefs({ muted: !prefs.muted })
        }}
      >
        <span className="audio-led" aria-hidden="true" />
        <span>{prefs.muted ? 'Muted' : 'Audio on'}</span>
      </button>

      <label className="audio-row">
        <span>Music</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(prefs.music * 100)}
          aria-label="Music volume"
          onPointerDown={unlockAudio}
          onChange={(event) => setAudioPrefs({ music: Number(event.currentTarget.value) / 100 })}
        />
      </label>

      <label className="audio-row">
        <span>Voice</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(prefs.voice * 100)}
          aria-label="Voice volume"
          onPointerDown={unlockAudio}
          onChange={(event) => setAudioPrefs({ voice: Number(event.currentTarget.value) / 100 })}
        />
      </label>
    </section>
  )
}
