import type { CSSProperties } from 'react'
import type { CheckResult, Decoded, Part } from '../lib/check'
import { splitCin } from '../lib/check'
import { LLPIN_FIELDS } from '../lib/codes'
import { problemMarks } from './NumberText'
import { VerdictIcon } from './Verdict'

const CIN_PARTS: Part[] = ['listing', 'industry', 'state', 'year', 'type', 'registration']

const PART_NAMES: Record<string, string> = {
  listing: 'Listing status',
  industry: 'Industry code',
  state: 'State',
  year: 'Year',
  type: 'Company type',
  registration: 'Registration no.',
}

// The two lines under each part: what it means, then what kind of part it is.
function describe(part: Part, d: Decoded): { meaning: string; detail: string } {
  switch (part) {
    case 'listing':
      return d.listing ? { meaning: d.listing.label, detail: 'Listing status' } : missing(part)
    case 'industry':
      // Digits only: NIC editions disagree on what they mean (CIN_SPEC.md section 2).
      return d.industry ? { meaning: 'Industry', detail: 'NIC code' } : missing(part)
    case 'state':
      if (!d.state) return missing(part)
      return { meaning: d.state.name, detail: d.state.registrar ? `Registrar: ${d.state.registrar}` : 'State' }
    case 'year':
      return d.year !== undefined ? { meaning: 'Incorporated', detail: 'Year' } : missing(part)
    case 'type':
      return d.type ? { meaning: d.type.short, detail: d.type.full } : missing(part)
    case 'registration':
      return d.registration ? { meaning: 'Registration no.', detail: '' } : missing(part)
    default:
      return missing(part)
  }
}

function missing(part: Part) {
  // The flag under the part already says what is wrong; the problem list says exactly how.
  return { meaning: PART_NAMES[part], detail: '' }
}

function positionLabel(start: number, length: number): string {
  if (length <= 1) return `${start + 1}`
  return `${start + 1}–${start + length}`
}

interface Props {
  row: CheckResult
  example?: boolean
}

export function Breakdown({ row, example = false }: Props) {
  const marks = problemMarks(row)

  if (row.kind === 'LLPIN') return <LlpinBreakdown row={row} marks={marks} />

  const parts = row.kind === 'CIN' ? splitCin(row.cleaned) : null
  if (!parts) return null

  let start = 0
  const segments = parts.map((chars, i) => {
    const part = CIN_PARTS[i]
    const range = { start, length: chars.length }
    start += chars.length

    // A part is flagged by a problem that names it or points inside it.
    let status: 'ok' | 'check' | 'invalid' = 'ok'
    for (const problem of row.problems) {
      const inside = problem.positions?.some((p) => p >= range.start && p < range.start + range.length)
      if (problem.part === part || inside) {
        if (problem.severity === 'invalid') status = 'invalid'
        else if (status === 'ok') status = 'check'
      }
    }
    return { part, chars, range, status, ...describe(part, row.decoded) }
  })

  return (
    <figure className="breakdown" aria-label={example ? 'Example: the parts of a CIN' : `The parts of ${row.display}`}>
      {example && (
        <figcaption className="breakdown-caption">
          <span className="pill">Example</span>
          <span className="breakdown-title">How a CIN is built</span>
        </figcaption>
      )}
      <ol className="segments">
        {segments.map((s, i) => (
          <li key={s.part} className={`segment segment-${s.status}`} style={{ '--i': i } as CSSProperties}>
            <span className="segment-pos">
              <span className="sr-only">Characters </span>
              {positionLabel(s.range.start, s.range.length)}
            </span>
            <span className="segment-chars">
              {s.chars === '' ? (
                <span className="segment-empty">
                  <span aria-hidden="true">–</span>
                  <span className="sr-only">missing</span>
                </span>
              ) : (
                [...s.chars].map((ch, j) => {
                  const severity = marks.get(s.range.start + j)
                  return severity ? (
                    <mark key={j} className={`hl hl-${severity}`}>
                      {ch}
                    </mark>
                  ) : (
                    <span key={j}>{ch}</span>
                  )
                })
              )}
            </span>
            <span className="segment-meaning">{s.meaning}</span>
            {s.detail && <span className="segment-detail">{s.detail}</span>}
            {s.status !== 'ok' && (
              <span className={`segment-flag flag-${s.status}`}>
                <VerdictIcon verdict={s.status} />
                {s.status === 'invalid' ? 'Problem' : 'Check'}
              </span>
            )}
          </li>
        ))}
      </ol>
    </figure>
  )
}

function LlpinBreakdown({ row, marks }: { row: CheckResult; marks: Map<number, 'invalid' | 'check'> }) {
  const status = row.verdict === 'valid' ? 'ok' : row.verdict
  return (
    <figure className="breakdown" aria-label={`The parts of ${row.display}`}>
      <div className="llpin-layout">
        <ol className="segments">
          <li className={`segment segment-${status}`}>
            <span className="segment-pos">
              <span className="sr-only">Characters </span>1–{row.cleaned.length}
            </span>
            <span className="segment-chars">
              {[...row.cleaned].map((ch, i) => {
                const severity = marks.get(i)
                const char = severity ? (
                  <mark className={`hl hl-${severity}`}>{ch}</mark>
                ) : (
                  <span>{ch}</span>
                )
                return (
                  <span key={i}>
                    {i === 3 && <span className="segment-sep">-</span>}
                    {char}
                  </span>
                )
              })}
            </span>
            <span className="segment-meaning">LLPIN</span>
            <span className="segment-detail">{LLPIN_FIELDS.type}</span>
          </li>
        </ol>
        <dl className="llpin-fields">
          <div>
            <dt>Listed or unlisted</dt>
            <dd>{LLPIN_FIELDS.listed}</dd>
          </div>
          <div>
            <dt>State</dt>
            <dd>{LLPIN_FIELDS.state}</dd>
          </div>
          <div>
            <dt>Year</dt>
            <dd>{LLPIN_FIELDS.year}</dd>
          </div>
        </dl>
      </div>
    </figure>
  )
}
