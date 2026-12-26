import type { ReactNode } from 'react'
import type { CheckResult } from '../lib/check'

// Long pasted lines are shortened so they cannot break the layout; the tooltip keeps the full text.
const MAX_SHOWN = 40

// Marks each character a problem points at, keeping the worse severity if two overlap.
export function problemMarks(row: CheckResult): Map<number, 'invalid' | 'check'> {
  const marks = new Map<number, 'invalid' | 'check'>()
  for (const problem of row.problems) {
    for (const pos of problem.positions ?? []) {
      if (marks.get(pos) !== 'invalid') marks.set(pos, problem.severity)
    }
  }
  return marks
}

export function NumberText({ row }: { row: CheckResult }) {
  const marks = problemMarks(row)
  const shown = row.cleaned.slice(0, MAX_SHOWN)
  const shortened = row.cleaned.length > MAX_SHOWN
  const content: ReactNode[] = []

  for (let i = 0; i < shown.length; i++) {
    if (row.kind === 'LLPIN' && i === 3) content.push('-')
    const severity = marks.get(i)
    content.push(
      severity ? (
        <mark key={i} className={`hl hl-${severity}`}>
          {shown[i]}
        </mark>
      ) : (
        shown[i]
      ),
    )
  }

  return (
    <span className="number" title={shortened || row.original !== row.display ? row.original : undefined}>
      {content}
      {shortened && '…'}
    </span>
  )
}
