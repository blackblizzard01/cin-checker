// CSV for download and tab-separated text for the clipboard (pastes straight into Excel).

import type { CheckResult } from './check'
import { rowFields, VERDICT_LABELS } from './fields'

// Ordered for a person reading the sheet: what it is, then what is wrong, then the details.
const HEADERS = [
  'No.',
  'Number',
  'Result',
  'Problems',
  'Suggested fix',
  'Same as number',
  'Company or LLP',
  'Listed',
  'State',
  'Registrar',
  'Year',
  'Company type',
  'Industry code (NIC)',
  'State code',
  'Type code',
  'Registration number',
  'As pasted',
]

function values(row: CheckResult): string[] {
  const f = rowFields(row)
  const d = row.decoded
  return [
    String(row.index),
    row.display,
    VERDICT_LABELS[row.verdict],
    row.problems.map((p) => p.message).join(' | '),
    row.problems.find((p) => p.fix)?.fix ?? '',
    row.duplicateOf === null ? '' : String(row.duplicateOf),
    f.kind,
    f.listed,
    f.state,
    f.registrar,
    f.year,
    f.typeFull,
    d.industry ?? '',
    d.state?.code ?? '',
    d.type?.code ?? '',
    d.registration ?? '',
    row.original,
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
