import type { RefObject } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
  onExample: () => void
  onClear: () => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
}

export function InputPanel({ value, onChange, onExample, onClear, textareaRef }: Props) {
  return (
    <div className="input-block">
      <div className="input-card">
        <div className="input-bar">
          <label htmlFor="numbers" className="input-label">
            CINs and LLPINs, one per line
          </label>
          <div className="input-actions">
            <button type="button" className="btn btn-pill" onClick={onExample}>
              Try an example
            </button>
            {value !== '' && (
              <button type="button" className="btn btn-quiet" onClick={onClear}>
                Clear
              </button>
            )}
          </div>
        </div>
        <textarea
          id="numbers"
          ref={textareaRef}
          className="input-text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={'L17110MH1973PLC019786\nAAA-1234'}
          rows={6}
          spellCheck={false}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          aria-describedby="paste-hint privacy-note"
        />
      </div>
      <p id="paste-hint" className="note">
        You can paste a column straight from Excel.
      </p>
      <p id="privacy-note" className="note note-tight">
        Checked in your browser. Your list is not uploaded.
      </p>
    </div>
  )
}
