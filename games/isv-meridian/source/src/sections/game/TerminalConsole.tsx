import { useEffect, useRef, useState } from 'react'
import { taskById } from '../../terminal/tasks.ts'
import { assemble, runCases, type CaseResult } from '../../terminal/x86.ts'
import type { SystemStage } from '../../game/ship.ts'
import type { ManualTab } from './FieldManual.tsx'
import ManualLink from '../ManualLink.tsx'
import {
  manualLabel,
  manualSectionForCodeHint,
  manualSectionForError,
  manualSectionForFailure,
} from '../manualLinks.ts'

interface TerminalConsoleProps {
  stage: SystemStage
  onComplete: (stageId: string) => void
  onFirstFail?: (stageId: string) => void
  onOpenManual?: (tab: ManualTab, section?: string) => void
}

const MAX_TEST_ROWS = 2
const PRIMER_KEY = 'csc3501.assemblyPrimer.v1'

interface FailureCheck {
  label: string
  expected: string
  actual: string
}

function sampleIndices(total: number, limit: number): number[] {
  if (total <= limit) return Array.from({ length: total }, (_, index) => index)

  return Array.from({ length: limit }, (_, index) => Math.round((index * (total - 1)) / (limit - 1)))
}

function primerPending(): boolean {
  try {
    return localStorage.getItem(PRIMER_KEY) !== 'seen'
  } catch {
    return true
  }
}

function parseFailureChecks(detail?: string): FailureCheck[] {
  if (!detail) return []

  return detail.split(' · ').flatMap((part) => {
    const match = /^(.+?): expected 0x([0-9A-F]+), got 0x([0-9A-F]+)$/.exec(part)
    if (!match) return []

    return [{ label: match[1], expected: match[2], actual: match[3] }]
  })
}

function HexDiff({ expected, actual }: { expected: string; actual: string }) {
  const width = Math.max(expected.length, actual.length)
  const right = actual.padStart(width, '0')

  return (
    <span className="terminal-hex-diff" aria-label={`expected ${expected}, got ${actual}`}>
      <span className="terminal-hex-got">
        {Array.from(right, (digit, index) => (
          <i key={`${digit}-${index}`} className={digit === expected.padStart(width, '0')[index] ? undefined : 'is-different'}>
            {digit}
          </i>
        ))}
      </span>
    </span>
  )
}

export default function TerminalConsole({ stage, onComplete, onFirstFail, onOpenManual }: TerminalConsoleProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [results, setResults] = useState<CaseResult[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [primerOpen, setPrimerOpen] = useState(primerPending)
  const primerActionRef = useRef<HTMLButtonElement>(null)

  const task = taskById(stage.taskId ?? '') ?? null
  const code = draft ?? task?.starter ?? ''

  const resetSource = () => {
    setDraft(null)
    setResults(null)
    setError(null)
    setHasFailed(false)
  }

  const dismissPrimer = () => {
    setPrimerOpen(false)
    try {
      localStorage.setItem(PRIMER_KEY, 'seen')
    } catch {}
  }

  const openPrimerManual = () => {
    dismissPrimer()
    onOpenManual?.('code', 'code-case')
  }

  useEffect(() => {
    if (primerOpen) primerActionRef.current?.focus()
  }, [primerOpen])

  const registerFailure = () => {
    if (hasFailed) return
    setHasFailed(true)
    onFirstFail?.(stage.id)
  }

  const runTask = () => {
    if (!task) return

    try {
      const program = assemble(code)
      const next = runCases(program, task.tests)
      setResults(next)
      setError(null)
      if (next.every((result) => result.passed)) {
        onComplete(stage.id)
      } else {
        registerFailure()
      }
    } catch (caught) {
      setResults(null)
      setError(caught instanceof Error ? caught.message : String(caught))
      registerFailure()
    }
  }

  const allPassed = results !== null && results.every((result) => result.passed)
  const firstFailedIndex = results?.findIndex((result) => !result.passed) ?? -1
  const failedSection = manualSectionForFailure(
    firstFailedIndex >= 0 ? results?.[firstFailedIndex]?.detail : undefined,
  )

  const formatRegs = (regs?: Partial<Record<string, number>>) =>
    regs
      ? Object.entries(regs)
          .map(([name, value]) => `${name}=${Number(value).toString(16).toUpperCase().padStart(4, '0')}`)
          .join(' ')
      : ''

  const formatMemory = (memory?: Record<number, number>) =>
    memory
      ? Object.entries(memory)
          .map(([address, value]) => `[${Number(address).toString(16).toUpperCase()}]=${Number(value).toString(16).toUpperCase().padStart(4, '0')}`)
          .join(' ')
      : ''

  const formatSetup = (setup?: { regs?: Partial<Record<string, number>>; memory?: Record<number, number> }) =>
    [formatRegs(setup?.regs), formatMemory(setup?.memory)].filter(Boolean).join(' · ') || 'empty machine'

  const formatExpectation = (expect: { regs?: Partial<Record<string, number>>; memory?: Record<number, number> }) =>
    [formatRegs(expect.regs), formatMemory(expect.memory)].filter(Boolean).join(' · ') || 'no named result'

  if (!task) {
    return (
      <div className="terminal-empty">
        <p className="unit-shut-kicker">No image mounted</p>
        <p>This terminal has no firmware image for the procedure.</p>
      </div>
    )
  }

  const failedTests: { result: CaseResult; index: number }[] = []
  results?.forEach((result, index) => {
    if (!result.passed) failedTests.push({ result, index })
  })

  const displayIndices =
    failedTests.length > 0
      ? failedTests.map(({ index }) => index)
      : sampleIndices(task.tests.length, MAX_TEST_ROWS)

  const shownTests = displayIndices.map((index) => ({
    test: task.tests[index],
    index,
    result: results?.[index],
  }))

  const focusedFailure = failedTests[0]
  const focusedChecks = parseFailureChecks(focusedFailure?.result.detail)

  return (
    <div className="terminal-console">
      <div className="terminal-main">
        <div className="terminal-brief">
          <div className="terminal-brief-head">
            <span>Work order · {stage.code}</span>
            <span className="terminal-brief-tools">
              {onOpenManual && (
                <button
                  type="button"
                  className="terminal-brief-manual"
                  onClick={() => onOpenManual('code', 'code-case')}
                  title="Open the assembly field manual"
                >
                  Manual ↗
                </button>
              )}
              <span className="terminal-brief-accept">Behavior checked</span>
            </span>
          </div>
          <p className="terminal-brief-copy">{task.summary}</p>
          <p className="terminal-objective">{task.objective}</p>

          <div className="terminal-rules">
            <span className="terminal-rules-label">Rules</span>
            <ul>
              {task.contract.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>

          {hasFailed && task.walkthrough && (
            <details className="terminal-walkthrough">
              <summary>Walkthrough</summary>
              <ol>
                {task.walkthrough.map((step, index) => (
                  <li key={step}>
                    <b>{String(index + 1).padStart(2, '0')}</b>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>

        <div className="terminal-editor">
          <textarea
            aria-label="Assembly source"
            className="terminal-textarea"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            value={code}
            onChange={(event) => {
              setDraft(event.target.value)
              setResults(null)
              setError(null)
            }}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                runTask()
              }
            }}
          />
        </div>

        {(error || results) && (
          <div aria-live="polite" className="terminal-output">
            {error && (
              <>
                <p className="ink-danger">{error}</p>
                <ManualLink section={manualSectionForError(error)} onOpen={onOpenManual} />
              </>
            )}
            {results && (
              <>
                <div className={`terminal-result-summary${allPassed ? ' is-pass' : ' is-fail'}`}>
                  <p className="terminal-result-state">
                    {allPassed ? 'ACCEPTED // firmware online' : `${failedTests.length} OF ${results.length} CASES FAILED`}
                  </p>
                  <p className="terminal-result-copy">
                    {allPassed
                      ? 'Every expected register and memory word matched.'
                      : 'The first mismatched value is marked below. Fix one thing, then run again.'}
                  </p>
                </div>

                {!allPassed && focusedFailure && (
                  <section className="terminal-diff" aria-label={`Failed case ${focusedFailure.index + 1}`}>
                    <header className="terminal-diff-head">
                      <span>
                        Case {String(focusedFailure.index + 1).padStart(2, '0')} · {focusedFailure.result.name}
                      </span>
                      <b>FAIL</b>
                    </header>
                    {focusedChecks.length > 0 ? (
                      <div className="terminal-diff-checks">
                        {focusedChecks.map((check) => (
                          <div className="terminal-check-row" key={check.label}>
                            <span className="terminal-check-label">{check.label}</span>
                            <span className="terminal-check-value">
                              <small>expected</small>0x{check.expected}
                            </span>
                            <span className="terminal-check-value is-got">
                              <small>got</small>
                              <span className="terminal-hex-number">0x<HexDiff expected={check.expected} actual={check.actual} /></span>
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="terminal-diff-error">{focusedFailure.result.detail}</p>
                    )}
                    {failedTests.length > 1 && (
                      <p className="terminal-diff-more">
                        +{failedTests.length - 1} more failing {failedTests.length === 2 ? 'case' : 'cases'} in the test rail.
                      </p>
                    )}
                    {firstFailedIndex >= 0 && (
                      <ManualLink section={failedSection} onOpen={onOpenManual}>
                        Case {String(firstFailedIndex + 1).padStart(2, '0')} failed · Manual · {manualLabel(failedSection)} →
                      </ManualLink>
                    )}
                  </section>
                )}

                {allPassed && (
                  <p className="terminal-result-pass-list">
                    {results.map((result) => result.name).join(' · ')}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        <div className="terminal-actions">
          {!error && !results && <p className="terminal-ready">READY · ctrl+enter to assemble</p>}
          <div className="terminal-buttons">
            {onOpenManual && (
              <button
                type="button"
                className="btn terminal-manual-button"
                onClick={() => onOpenManual('code', 'code-case')}
                title="Open the assembly field manual"
              >
                ? Field manual
              </button>
            )}
            <button type="button" className="btn" onClick={resetSource}>
              Reset
            </button>
            <button type="button" className="btn btn-live" onClick={runTask}>
              Assemble &amp; run
            </button>
          </div>
        </div>
      </div>

      <aside className="terminal-tests-rail" aria-label="Expected test cases">
        <div className={`terminal-tests-rail-head${failedTests.length > 0 ? ' is-failed' : ''}`}>
          <span>{failedTests.length > 0 ? 'Failed cases' : 'Expected tests'}</span>
          <span>
            {failedTests.length > 0 ? `${failedTests.length} / ${task.tests.length} failed` : `${task.tests.length} cases`}
          </span>
        </div>
        <ol className="terminal-test-rail-list">
          {shownTests.map(({ test, index, result }) => (
            <li
              key={`${test.name}-${index}`}
              className={result ? (result.passed ? 'is-passed' : 'is-failed') : undefined}
            >
              <span className="terminal-test-rail-top">
                <span className="terminal-test-rail-name">
                  {String(index + 1).padStart(2, '0')} · {test.name}
                </span>
                {result && (
                  <span className={`terminal-test-rail-verdict ${result.passed ? 'is-pass' : 'is-fail'}`}>
                    {result.passed ? 'PASS' : 'FAIL'}
                  </span>
                )}
              </span>
              <code>
                <span>{formatSetup(test.setup)}</span>
                <span className="terminal-test-rail-arrow" aria-hidden="true">
                  →
                </span>
                <span>{formatExpectation(test.expect)}</span>
              </code>
              {result && !result.passed && (
                <div className="terminal-test-rail-result">
                  <span>Mismatch</span>
                  {parseFailureChecks(result.detail).length > 0 ? (
                    parseFailureChecks(result.detail).map((check) => (
                      <p className="terminal-test-rail-check" key={check.label}>
                        <b>{check.label}</b>
                        <em>expected 0x{check.expected}</em>
                        <em className="is-got">got 0x{check.actual}</em>
                      </p>
                    ))
                  ) : (
                    <p>{result.detail}</p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
        <div className="terminal-tests-hints">
          <div className="terminal-hint-stack">
            <details className="terminal-hint">
              <summary>Hint</summary>
              <p>{task.conceptHint ?? task.hint}</p>
              <ManualLink
                section={manualSectionForCodeHint(task.conceptHint ?? task.hint)}
                onOpen={onOpenManual}
              />
            </details>
            {hasFailed && (
              <details className="terminal-hint">
                <summary>Exact hint</summary>
                <p>{task.hint}</p>
                <ManualLink section={manualSectionForCodeHint(task.hint)} onOpen={onOpenManual} />
              </details>
            )}
          </div>
        </div>
        <p className="terminal-acceptance">
          {failedTests.length > 0
            ? `${failedTests.length} failed · ${task.tests.length} cases checked`
            : shownTests.length === task.tests.length
              ? `All ${task.tests.length} cases shown`
              : `${shownTests.length} examples · ${task.tests.length} cases checked`}
        </p>
      </aside>

      {primerOpen && (
        <div className="terminal-primer-scrim">
          <div
            className="terminal-primer-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="terminal-primer-title"
          >
            <header className="terminal-primer-head">
              <span>New procedure // firmware</span>
              <span>Field manual inside</span>
            </header>
            <p className="hud-label">Before you touch the image</p>
            <h3 id="terminal-primer-title">This bay runs a program, not a gate puzzle.</h3>
            <p className="terminal-primer-copy">
              There are no wires to place here. Registers arrive preloaded, and every expected value is checked by the
              cases on the right. The field manual has a short assembly quick start if the syntax is unfamiliar.
            </p>
            <ol className="terminal-primer-steps">
              <li>
                <b>01</b>
                <span>
                  <strong>Read the registers.</strong> <code>ax</code>, <code>bx</code>, and <code>cx</code> are your
                  inputs. The contract says which ones must survive.
                </span>
              </li>
              <li>
                <b>02</b>
                <span>
                  <strong>Edit one line at a time.</strong> Comments start with <code>;</code>. The starter is a working
                  image with one wrong instruction.
                </span>
              </li>
              <li>
                <b>03</b>
                <span>
                  <strong>Run every case.</strong> Failed cases now show expected versus actual values, highlighted at the
                  first difference.
                </span>
              </li>
            </ol>
            <div className="terminal-primer-actions">
              <button ref={primerActionRef} type="button" className="btn btn-action" onClick={openPrimerManual}>
                Open field manual
              </button>
              <button type="button" className="btn" onClick={dismissPrimer}>
                Start with the starter
              </button>
            </div>
            <p className="terminal-primer-foot">
              You can reopen the manual any time with <strong>? Field manual</strong>, or <kbd>Esc</kbd> to close it.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
