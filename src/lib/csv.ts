// CSV for download and tab-separated text for the clipboard (pastes straight into Excel).

import type { CheckResult } from './check'
import { rowFields, VERDICT_LABELS } from './fields'

const HEADERS = [
  'Line',
  'Input',
  'Number',
  'Result',
  'Company or LLP',
  'Listed',
  'State',
  'Registrar',
  'Year',
  'Company type',
  'Problems',
  'Same as line',
]

function values(row: CheckResult): string[] {
  const f = rowFields(row)
  return [
    String(row.line),
    row.original,
    row.display,
    VERDICT_LABELS[row.verdict],
    f.kind,
    f.listed,
    f.state,
    f.registrar,
    f.year,
    f.typeFull,
    row.problems.map((p) => p.message).join(' '),
    row.duplicateOf === null ? '' : String(row.duplicateOf),
  ]
}

// Excel runs a cell that starts with one of these as a formula. The apostrophe stops it.
function defuse(value: string): string {
  return /^[=+\-@]/.test(value) ? `'${value}` : value
}

function csvCell(value: string): string {
  const safe = defuse(value)
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

function tsvCell(value: string): string {
  return defuse(value).replace(/[\t\r\n]+/g, ' ')
}

export function toCsv(rows: CheckResult[]): string {
  return [HEADERS, ...rows.map(values)].map((cells) => cells.map(csvCell).join(',')).join('\r\n')
}

export function toTsv(rows: CheckResult[]): string {
  return [HEADERS, ...rows.map(values)].map((cells) => cells.map(tsvCell).join('\t')).join('\n')
}
