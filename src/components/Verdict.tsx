import type { Verdict } from '../lib/check'
import { VERDICT_LABELS } from '../lib/fields'

// Verdicts always pair colour with an icon and a word, so colour is never the only signal.
export function VerdictIcon({ verdict }: { verdict: Verdict }) {
  return (
    <svg className="verdict-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="7.25" fill="currentColor" />
      {verdict === 'valid' && (
        <path d="M4.75 8.25l2.25 2.25 4.25-4.5" fill="none" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {verdict === 'check' && (
        <>
          <path d="M8 4.5v4.25" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="8" cy="11.25" r="1" fill="#fff" />
        </>
      )}
      {verdict === 'invalid' && (
        <path d="M5.5 5.5l5 5m0-5l-5 5" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" />
      )}
    </svg>
  )
}

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return (
    <span className={`verdict verdict-${verdict}`}>
      <VerdictIcon verdict={verdict} />
      {VERDICT_LABELS[verdict]}
    </span>
  )
}
