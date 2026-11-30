# G.R.E.G. temporary soundtrack and custom music

Three original, sample-free additive-synth loops ship with the game: `kestrel-exploration.wav` (32 seconds), `kestrel-emergency.wav` (26⅔ seconds), and `kestrel-ending.wav` (20 seconds). They combine warm pads, sparse bell melodies, and quiet electronic pulses. The deterministic source score is `tools/render-temporary-music.mjs`; run it with Node to regenerate the WAV files. No third-party recordings or music are used.

Exploration continues across rooms and puzzle interfaces. The Garden scrubber emergency crossfades to its tense variation and back after repair. The uplifting ending theme begins at launch ignition and continues through the credits. Tails wrap across each loop boundary instead of ending abruptly.

Place your own music files in this folder, then edit `dist/js/audio-config.js`:

```js
export const MUSIC_TRACKS=Object.freeze({
  exploration:'../assets/music/exploration.ogg',
  emergency:'../assets/music/emergency.ogg',
  ending:'../assets/music/ending.ogg',
});
```

Replace a temporary track's entire `{src, loopStart, loopEnd}` entry with a simple path string as in the example above. The supplied loops include 100 ms of wrapped audio at either end to protect their loop points during browser resampling; your replacement string loops the whole file. Set an entry to `null` to disable that mood. Tracks crossfade over 1.2 seconds using the existing gesture-started AudioContext. Paths remain relative to the game when hosted in a subdirectory. Missing optional files never block gameplay. Reload after changing configuration or replacing a cached file.

Use browser-supported Ogg, MP3 or WAV files. Trim silence and export loop-ready audio with matching start/end boundaries; Ogg or WAV usually avoids MP3 encoder padding. Keep files lightweight and use only music you have permission to distribute. A missing or unsupported optional track never blocks gameplay.

Music and room ambience share **Music/Ambience Volume**. All audio obeys Master Volume and Mute. Music uses a quiet mix level (`MUSIC_LEVEL` in the same configuration). Room textures are synthesized and require no files.

## Release audio correction

The old master path multiplied every sound by 0.38 at 100%, and short exponential envelopes spent most of their duration near silence. The master now uses the actual selected value, and interaction cues have an audible attack/body/release. Individual quiet presets were calibrated; the steam effect retains its previous output level. Alarms use Sound Effects Volume. A shared compressor and peak safeguard protect the full mix, including optional music, before the master control.
