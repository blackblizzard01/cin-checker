import { Fragment, useState } from 'react'
import type { MouseEvent } from 'react'
import type { CheckOutput, CheckResult, Verdict } from '../lib/check'
import { toCsv, toTsv } from '../lib/csv'
import { rowFields } from '../lib/fields'
import { fixedList, hasFixes } from '../lib/fixes'
import { MAX_ROWS } from '../lib/parse'
import { Breakdown } from './Breakdown'
import { NumberText } from './NumberText'
import { VerdictBadge, VerdictIcon } from './Verdict'
import { useMediaQuery } from './useMediaQuery'

const PAGE = 100

type Filter = 'all' | Verdict

const FILTER_LABELS: Record<Verdict, string> = { valid: 'valid', check: 'to check', invalid: 'invalid' }

const NO_MATCHES: Record<Verdict, string> = {
  valid: 'No valid numbers in this list',
  check: 'No numbers to check in this list',
  invalid: 'No invalid numbers in this list',
}

const format = (n: number) => n.toLocaleString('en-IN')

interface Props {
  output: CheckOutput
  onFix: (row: CheckResult, fix: string) => void
}

export function Results({ output, onFix }: Props) {
  const { rows, truncated } = output
  const wide = useMediaQuery('(min-width: 900px)')
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<string | null>(null)
  // The page size resets whenever a new list is checked.
  const [page, setPage] = useState({ rows, limit: PAGE })
  const [copyStatus, setCopyStatus] = useState('')

  const counts: Record<Verdict, number> = { valid: 0, check: 0, invalid: 0 }
  for (const row of rows) counts[row.verdict]++

  const filtered = filter === 'all' ? rows : rows.filter((row) => row.verdict === filter)
  const limit = page.rows === rows ? page.limit : PAGE
  const visible = filtered.slice(0, limit)
  const nothingRecognised = rows.every((row) => row.kind === 'unknown')

  const keyOf = (row: CheckResult) => `${row.line}:${row.cleaned}`
  // A single number opens on its own; after that the person decides.
  const isOpen = (row: CheckResult) => selected === keyOf(row) || (rows.length === 1 && selected === null)
  const toggle = (row: CheckResult) => setSelected(isOpen(row) ? '' : keyOf(row))

  const summary =
    `${format(rows.length)} checked: ${format(counts.valid)} valid, ` +
    `${format(counts.check)} to check, ${format(counts.invalid)} invalid`

  async function copy() {
    try {
      await navigator.clipboard.writeText(toTsv(rows))
      setCopyStatus(`Copied ${format(rows.length)} ${rows.length === 1 ? 'row' : 'rows'}.`)
    } catch {
      setCopyStatus('Copy did not work in this browser. Use Download CSV instead.')
    }
  }

  async function copyFixed() {
    const { text, fixed } = fixedList(rows)
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus(
        `Copied ${format(rows.length)} ${rows.length === 1 ? 'number' : 'numbers'}. ` +
          `${format(fixed)} ${fixed === 1 ? 'was' : 'were'} fixed.`,
      )
    } catch {
      setCopyStatus('Copy did not work in this browser. Use Apply fix on each line instead.')
    }
  }

  // The Apply fix button disappears once its problem is gone, which would drop keyboard
  // focus to the top of the page. Move focus to that row's number instead.
  function fixAndKeepFocus(row: CheckResult, fix: string) {
    onFix(row, fix)
    requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`.number-button[data-line="${row.line}"]`)?.focus()
    })
  }

  function download() {
    // The byte-order mark makes Excel read the file as UTF-8.
    const blob = new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    // Dated so repeat downloads don't overwrite each other.
    link.download = `cin-check-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <section className="results" aria-labelledby="results-heading">
      <h2 id="results-heading" className="sr-only">
        Results
      </h2>

      <div className="toolbar">
        <div className="filters" role="group" aria-label="Show">
          <button
            type="button"
            className="chip"
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            <span className="num">{format(rows.length)}</span> checked
          </button>
          {(['valid', 'check', 'invalid'] as Verdict[]).map((verdict) => (
            <button
              key={verdict}
              type="button"
              className={`chip chip-${verdict}`}
              aria-pressed={filter === verdict}
              onClick={() => setFilter(filter === verdict ? 'all' : verdict)}
            >
              <VerdictIcon verdict={verdict} />
              <span className="num">{format(counts[verdict])}</span> {FILTER_LABELS[verdict]}
            </button>
          ))}
        </div>
        <div className="actions">
          {hasFixes(rows) && (
            <button type="button" className="btn btn-outline" onClick={copyFixed}>
              Copy fixed list
            </button>
          )}
          <button type="button" className="btn btn-outline" onClick={copy}>
            Copy
          </button>
          <button type="button" className="btn btn-primary" onClick={download}>
            Download CSV
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {summary}
      </p>
      <p className="status" aria-live="polite">
        {copyStatus}
      </p>

      {truncated && (
        <p className="notice">
          Only the first {format(MAX_ROWS)} numbers were checked. Split the list to check the rest.
        </p>
      )}
      {nothingRecognised && (
        <p className="notice">
          Nothing here looks like a CIN or LLPIN. Paste CINs (21 characters, like L17110MH1973PLC019786) or LLPINs
          (like AAA-1234), one per line.
        </p>
      )}

      {visible.length === 0 ? (
        <p className="empty-filter">{NO_MATCHES[filter as Verdict]}</p>
      ) : wide ? (
        <ResultTable rows={visible} isOpen={isOpen} onToggle={toggle} onFix={fixAndKeepFocus} />
      ) : (
        <ResultCards rows={visible} isOpen={isOpen} onToggle={toggle} onFix={fixAndKeepFocus} />
      )}

      {filtered.length > limit && (
        <div className="more">
          <button type="button" className="btn btn-outline" onClick={() => setPage({ rows, limit: limit + PAGE })}>
            Show {format(Math.min(PAGE, filtered.length - limit))} more
          </button>
          <span className="more-count">
            Showing {format(limit)} of {format(filtered.length)}
          </span>
        </div>
      )}
    </section>
  )
}

interface ListProps {
  rows: CheckResult[]
  isOpen: (row: CheckResult) => boolean
  onToggle: (row: CheckResult) => void
  onFix: (row: CheckResult, fix: string) => void
}

function ResultTable({ rows, isOpen, onToggle, onFix }: ListProps) {
  // Clicking anywhere on a row opens it, except on its own buttons.
  function rowClick(e: MouseEvent, row: CheckResult) {
    if (row.kind === 'unknown' || (e.target as HTMLElement).closest('button')) return
    onToggle(row)
  }

  return (
    <div className="table-frame">
    <table className="result-table">
      <thead>
        <tr>
          <th scope="col" className="cell-line">
            Line
          </th>
          <th scope="col">Number</th>
          <th scope="col">Result</th>
          <th scope="col">Company or LLP</th>
          <th scope="col">Listed</th>
          <th scope="col">State</th>
          <th scope="col">Year</th>
          <th scope="col">Type</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const f = rowFields(row)
          const open = isOpen(row)
          return (
            <Fragment key={`${row.line}:${row.original}:${row.cleaned}`}>
              <tr
                className={`result-row${open ? ' is-open' : ''}${row.kind === 'unknown' ? '' : ' is-clickable'}`}
                onClick={(e) => rowClick(e, row)}
              >
                <td className="cell-line num">{format(row.line)}</td>
                <td className="cell-number">
                  <RowHead row={row} open={open} onToggle={onToggle} onFix={onFix} showLine={false} />
                </td>
                <td>
                  <VerdictBadge verdict={row.verdict} />
                </td>
                <td>
                  <Value text={f.kind} />
                </td>
                <td>
                  <Value text={f.listed} />
                </td>
                <td>
                  <Value text={f.state} />
                  {f.registrar && <span className="sub">Registrar: {f.registrar}</span>}
                </td>
                <td className={row.kind === 'CIN' ? 'num' : undefined}>
                  <Value text={f.year} />
                </td>
                <td>
                  <Value text={f.type} />
                </td>
              </tr>
              {open && (
                <tr className="detail-row">
                  <td colSpan={8}>
                    <Breakdown row={row} />
                  </td>
                </tr>
              )}
            </Fragment>
          )
        })}
      </tbody>
    </table>
    </div>
  )
}

function ResultCards({ rows, isOpen, onToggle, onFix }: ListProps) {
  return (
    <ul className="result-cards">
      {rows.map((row) => {
        const f = rowFields(row)
        const open = isOpen(row)
        return (
          <li key={`${row.line}:${row.original}:${row.cleaned}`} className={`card${open ? ' is-open' : ''}`}>
            <div className="card-top">
              <RowHead row={row} open={open} onToggle={onToggle} onFix={onFix} />
              <VerdictBadge verdict={row.verdict} />
            </div>
            {row.kind !== 'unknown' && (
              <dl className="card-fields">
                <div>
                  <dt>Company or LLP</dt>
                  <dd>{f.kind}</dd>
                </div>
                <div>
                  <dt>Listed</dt>
                  <dd>
                    <Value text={f.listed} />
                  </dd>
                </div>
                <div>
                  <dt>State</dt>
                  <dd>
                    <Value text={f.state} />
                    {f.registrar && <span className="sub">Registrar: {f.registrar}</span>}
                  </dd>
                </div>
                <div>
                  <dt>Year</dt>
                  <dd className={row.kind === 'CIN' ? 'num' : undefined}>
                    <Value text={f.year} />
                  </dd>
                </div>
                <div className="card-wide">
                  <dt>Type</dt>
                  <dd>
                    <Value text={f.type} />
                  </dd>
                </div>
              </dl>
            )}
            {open && <Breakdown row={row} />}
          </li>
        )
      })}
    </ul>
  )
}

interface RowHeadProps {
  row: CheckResult
  open: boolean
  onToggle: (row: CheckResult) => void
  onFix: (row: CheckResult, fix: string) => void
  showLine?: boolean // the table has its own Line column
}

// The number, then its problems: always visible, never hidden behind a click.
function RowHead({ row, open, onToggle, onFix, showLine = true }: RowHeadProps) {
  const offered = new Set<string>()

  return (
    <div className="row-head">
      {showLine && <span className="row-line">Line {format(row.line)}</span>}
      {row.kind === 'unknown' ? (
        <span className="number-plain">
          <NumberText row={row} />
        </span>
      ) : (
        <button
          type="button"
          className="number-button"
          data-line={row.line}
          aria-expanded={open}
          onClick={() => onToggle(row)}
        >
          <NumberText row={row} />
          <svg className="chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="sr-only">{open ? 'Hide parts' : 'Show parts'}</span>
        </button>
      )}
      {row.duplicateOf !== null && <p className="dup">Same as line {format(row.duplicateOf)}</p>}
      {row.problems.length > 0 && (
        <ul className="problems">
          {row.problems.map((problem, i) => {
            // Several mix-ups share one fix; offer the button once.
            const showFix = problem.fix !== undefined && !offered.has(problem.fix)
            if (problem.fix) offered.add(problem.fix)
            return (
              <li key={i} className={`problem problem-${problem.severity}`}>
                <span>{problem.message}</span>
                {showFix && (
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => onFix(row, problem.fix!)}
                    aria-label={`Fix line ${row.line}: change it to ${problem.fix}`}
                  >
                    Apply fix
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Value({ text }: { text: string }) {
  if (text) return <>{text}</>
  return (
    <span className="blank">
      <span aria-hidden="true">–</span>
      <span className="sr-only">Not readable</span>
    </span>
  )
}
