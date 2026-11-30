import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { voiceFileName } from '../src/game/audio.ts'
import {
  CHAPTERS,
  ENDINGS,
  chapterRecord,
  chapterTurnBeat,
  stageCompleteBeat,
  stageFirstFailBeat,
  stageOpenBeat,
} from '../src/game/narrative.ts'
import { SHIP_NAME, stageById, systemById } from '../src/game/ship.ts'

interface Row {
  key: string
  stage: string
  who: string
}

const rows: Row[] = []

for (const chapter of CHAPTERS) {
  const system = systemById(chapter.systemId)
  if (!system) continue

  for (const stage of system.stages) {
    for (const beat of [
      stageOpenBeat(stage.id),
      stageFirstFailBeat(stage.id),
      stageCompleteBeat(stage.id),
    ]) {
      if (beat) rows.push({ key: beat.id, stage: stage.code, who: beat.speaker })
    }
  }

  const record = chapterRecord(chapter.id)
  if (record) {
    rows.push({
      key: record.id,
      stage: stageById(record.recoveredAtStageId)?.code ?? '',
      who: 'RECORDED LOG',
    })
  }

  const turn = chapterTurnBeat(chapter.id)
  const lastStage = system.stages[system.stages.length - 1]
  if (turn && lastStage) rows.push({ key: turn.id, stage: lastStage.code, who: turn.speaker })
}

for (const ending of ENDINGS) {
  rows.push({ key: `${ending.id}:body`, stage: 'ENDING', who: 'NARRATION' })
  rows.push({ key: `${ending.id}:final`, stage: 'ENDING', who: 'MIRA' })
}

const here = dirname(fileURLToPath(import.meta.url))
const projectRoot = resolve(here, '..')
const outFile = resolve(projectRoot, 'docs/voice-filenames.txt')

const header = [
  `${SHIP_NAME} // voice clip filenames`,
  '',
  'Drop the ElevenLabs exports into public/audio/voice/ using the first column.',
  'One clip per story cue. The game plays a cue when that line appears on screen.',
  'Missing files are skipped silently, so partial recordings are fine.',
  '',
  'filename\tcue key\tstage\tspeaker',
].join('\n')

const body = rows
  .map((row) => `${voiceFileName(row.key)}\t${row.key}\t${row.stage}\t${row.who}`)
  .join('\n')

mkdirSync(dirname(outFile), { recursive: true })
writeFileSync(outFile, `${header}\n${body}\n`, 'utf8')

console.log(`Wrote ${outFile}`)
console.log(`${rows.length} clips across ${CHAPTERS.length} chapters and ${ENDINGS.length} endings`)
