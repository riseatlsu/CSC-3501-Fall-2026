import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { SHIP_INTELLIGENCE, SHIP_NAME, stageById, systemById } from '../src/game/ship.ts'
import {
  CHAPTERS,
  ENDINGS,
  STORY_BEATS,
  chapterRecord,
  chapterTurnBeat,
  stageCompleteBeat,
  stageFirstFailBeat,
  stageOpenBeat,
  type Chapter,
  type Ending,
} from '../src/game/narrative.ts'

const here = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(here, '..')
const outHtml = resolve(projectRoot, 'docs/voice-script.source.html')

const speech: string[] = []

const tidy = (value: string): string =>
  value
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\s*[\u2014\u2013]\s*/g, ' - ')

const esc = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const say = (value: string): string => {
  speech.push(tidy(value))
  return esc(tidy(value)).split('\n').join('<br>')
}

const pad = (value: number): string => String(value).padStart(2, '0')

function cue(key: string, stageCode: string, who: string, when: string, text: string): string {
  return [
    '<div class="cue">',
    `<p class="meta"><code>${esc(key)}</code><span class="stage">${esc(stageCode)}</span>` +
      `<span class="who">${esc(who)}</span><span class="when">${esc(when)}</span></p>`,
    `<p class="line">${say(text)}</p>`,
    '</div>',
  ].join('')
}

function logCue(chapter: Chapter): string {
  const record = chapterRecord(chapter.id)
  if (!record) return ''
  const code = stageById(record.recoveredAtStageId)?.code ?? record.recoveredAtStageId
  return [
    '<div class="cue log">',
    `<p class="meta"><code>${esc(record.id)}</code><span class="who">RECORDED LOG</span>` +
      `<span class="when">recovered at ${esc(code)}</span></p>`,
    `<p class="log-title">${esc(record.title)}</p>`,
    `<pre>${say(record.body)}</pre>`,
    '</div>',
  ].join('')
}

function chapterHtml(chapter: Chapter): string {
  const system = systemById(chapter.systemId)
  if (!system) throw new Error(`voice script: no system for chapter ${chapter.id}`)

  const stageCues = system.stages.map((stage) => {
    const open = stageOpenBeat(stage.id)
    const fail = stageFirstFailBeat(stage.id)
    const complete = stageCompleteBeat(stage.id)
    return [
      open ? cue(open.id, stage.code, open.speaker, 'deck opens', open.text) : '',
      fail ? cue(fail.id, stage.code, fail.speaker, 'first failed check', fail.text) : '',
      complete ? cue(complete.id, stage.code, complete.speaker, 'deck restored', complete.text) : '',
    ].join('')
  })

  const turn = chapterTurnBeat(chapter.id)

  return [
    '<section class="chapter">',
    '<header class="chapter-head">',
    `<span class="chapter-no">CH ${pad(chapter.number)}</span>`,
    `<h2>${esc(chapter.title)}</h2>`,
    `<span class="chapter-system">${esc(system.name)}</span>`,
    '</header>',
    stageCues.join(''),
    logCue(chapter),
    turn
      ? cue(
          turn.id,
          system.stages[system.stages.length - 1].code,
          turn.speaker,
          'chapter complete',
          turn.text,
        )
      : '',
    '</section>',
  ].join('')
}

function endingHtml(ending: Ending): string {
  return [
    '<section class="ending">',
    '<header class="ending-head">',
    `<h2>${esc(ending.title)}</h2>`,
    `<code>${esc(ending.id)}</code>`,
    '</header>',
    `<p class="meta"><span class="who">NARRATION</span><code>${esc(ending.id)}:body</code></p>`,
    `<p class="line">${say(ending.body)}</p>`,
    `<p class="meta"><span class="who">${esc(SHIP_INTELLIGENCE)}</span><code>${esc(
      ending.id,
    )}:final</code><span class="when">final line</span></p>`,
    `<p class="line">${say(ending.finalLine)}</p>`,
    '</section>',
  ].join('')
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${SHIP_NAME} — Voice Lines</title>
<style>
  @page { size: A4; margin: 20mm 20mm 18mm; }
  *, *::before, *::after { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
    font-size: 10.6pt;
    line-height: 1.55;
    color: #15171c;
  }
  p { margin: 0; orphans: 2; widows: 2; }

  .masthead { border-bottom: 2px solid #15171c; padding-bottom: 6mm; margin-bottom: 9mm; }
  .eyebrow {
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 8pt;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #96602c;
    margin-bottom: 3mm;
  }
  .masthead h1 {
    font-weight: 400;
    font-size: 34pt;
    line-height: 1.05;
    letter-spacing: -0.02em;
    margin: 0 0 4mm;
  }
  .masthead h1 .ship { color: #96602c; }
  .note { font-size: 9.6pt; color: #4a5059; max-width: 148mm; }

  .chapter-head {
    margin-top: 9mm;
    display: flex;
    align-items: baseline;
    gap: 3mm;
    border-bottom: 1px solid #cfd3d9;
    padding-bottom: 3mm;
    margin-bottom: 6mm;
    break-after: avoid;
  }
  .chapter-no {
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 8pt;
    letter-spacing: 0.07em;
    color: #96602c;
  }
  .chapter-head h2 { font-size: 22pt; font-weight: 400; margin: 0; letter-spacing: -0.01em; flex: 1; }
  .chapter-system {
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 7.8pt;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: #8b9099;
  }

  .cue { margin-bottom: 5.5mm; break-inside: avoid; }
  .meta {
    display: flex;
    align-items: baseline;
    gap: 2.5mm;
    margin-bottom: 1.6mm;
    font-family: 'Segoe UI', Arial, sans-serif;
    font-size: 7.2pt;
    letter-spacing: 0.035em;
    color: #9aa0a8;
  }
  .meta code {
    font-family: Consolas, 'Cascadia Mono', monospace;
    font-size: 7.6pt;
    letter-spacing: 0;
    color: #6d737c;
  }
  .meta .stage { color: #96602c; letter-spacing: 0.06em; }
  .meta .who {
    color: #96602c;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .meta .when { color: #9aa0a8; }
  .line { font-size: 12pt; line-height: 1.45; }

  .cue.log {
    border-left: 2.5px solid #96602c;
    background: #f6f3ee;
    padding: 4mm 5mm;
  }
  .log-title {
    font-family: Consolas, 'Cascadia Mono', monospace;
    font-size: 9.6pt;
    letter-spacing: 0.1em;
    margin-bottom: 2mm;
  }
  .cue.log pre {
    margin: 0;
    font-family: Consolas, 'Cascadia Mono', monospace;
    font-size: 8.8pt;
    line-height: 1.6;
    white-space: pre-wrap;
    color: #3a3f48;
  }
  .cue.log .meta { margin-bottom: 2.4mm; }

  .endings { page-break-before: always; break-inside: avoid; }
  .ending { break-inside: avoid; }
  .ending + .ending { page-break-before: avoid; margin-top: 14mm; }
  .ending-head {
    display: flex;
    align-items: baseline;
    gap: 3mm;
    border-bottom: 1px solid #cfd3d9;
    padding-bottom: 3mm;
    margin-bottom: 6mm;
  }
  .ending-head h2 { font-size: 20pt; font-weight: 400; margin: 0; flex: 1; }
  .ending-head code {
    font-family: Consolas, 'Cascadia Mono', monospace;
    font-size: 7.6pt;
    color: #8b9099;
  }
  .ending .line { margin-bottom: 7mm; }
</style>
</head>
<body>

<header class="masthead">
  <p class="eyebrow">${esc(SHIP_NAME)} // voice lines</p>
  <h1>Story script</h1>
  <p class="note">Every line spoken in the campaign, in play order: ${esc(
    SHIP_INTELLIGENCE,
  )}'s transmissions, the recovered logs, and the three endings. The code beside each cue is that line's key, so a recorded clip can be wired to the event that fires it. Keys are labels; they are not read aloud.</p>
</header>

${CHAPTERS.map(chapterHtml).join('')}

<section class="endings">
${ENDINGS.map(endingHtml).join('')}
</section>

</body>
</html>
`

mkdirSync(dirname(outHtml), { recursive: true })
writeFileSync(outHtml, html, 'utf8')

const words = speech.join(' ').trim().split(/\s+/).filter(Boolean).length
console.log(`Wrote ${outHtml}`)
console.log(`${speech.length} lines, ${words} words`)
console.log(`${CHAPTERS.length} chapters, ${STORY_BEATS.length} beats, ${ENDINGS.length} endings`)
