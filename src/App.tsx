import { useEffect, useMemo, useRef, useState } from 'react'
import { Breakdown } from './components/Breakdown'
import { InputPanel } from './components/InputPanel'
import { Results } from './components/Results'
import type { CheckResult } from './lib/check'
import { checkInput } from './lib/check'
import { applyFix } from './lib/parse'

// Listed, unlisted, foreign-owned, one LLPIN and two broken numbers (BUILDPLAN.md).
const EXAMPLE = [
  'L17110MH1973PLC019786',
  'U72200TN2004PTC053982',
  'U15549PN1992FTC065522',
  'AAA-1234',
  'L17110MH1973PLCO19786',
  'L1711MH1973PLC019786',
].join('\n')

const SAMPLE_CIN = 'L17110MH1973PLC019786'

// Long enough to skip work between keystrokes, short enough to feel instant.
const DEBOUNCE_MS = 150

function App() {
  const [text, setText] = useState('')
  const [checkedText, setCheckedText] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function update(value: string, immediate = false) {
    setText(value)
    window.clearTimeout(timer.current)
    if (immediate) setCheckedText(value)
    else timer.current = window.setTimeout(() => setCheckedText(value), DEBOUNCE_MS)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const output = useMemo(() => checkInput(checkedText), [checkedText])
  const sample = useMemo(() => checkInput(SAMPLE_CIN).rows[0], [])

  function clear() {
    update('', true)
    textareaRef.current?.focus()
  }

  function fix(row: CheckResult, corrected: string) {
    update(applyFix(text, row.line, row.column, row.original, corrected), true)
  }

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <span className="wordmark">CIN checker</span>
          <span className="header-tag">Free tool for CINs and LLPINs</span>
        </div>
      </header>

      <main className="wrap">
        <div className="intro">
          <h1>
            Check CINs and LLPINs, <span className="accent">part by part.</span>
          </h1>
          <p className="lede">Paste company or LLP numbers to see what each part means and catch typos.</p>
        </div>

        <InputPanel
          value={text}
          onChange={(value) => update(value)}
          onExample={() => update(EXAMPLE, true)}
          onClear={clear}
          textareaRef={textareaRef}
        />

        {output.rows.length === 0 ? (
          <section className="example" aria-label="Example">
            <Breakdown row={sample} example />
          </section>
        ) : (
          <Results output={output} onFix={fix} />
        )}
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <p>This checks the format. It does not confirm that a company exists or is active.</p>
          <p>Take-home project, not an official FileSure page.</p>
        </div>
      </footer>
    </>
  )
}

export default App
