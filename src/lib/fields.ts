// Plain-text values for each result column, shared by the table, the cards and the CSV.

import type { CheckResult, Verdict } from './check'
import { LLPIN_FIELDS } from './codes'

export const VERDICT_LABELS: Record<Verdict, string> = {
  valid: 'Valid format',
  check: 'Check',
  invalid: 'Invalid',
}

export interface RowFields {
  kind: string
  listed: string
  state: string
  registrar: string
  year: string
  type: string
  typeFull: string
}

// Empty strings mean "could not be read"; the page shows a dash for them.
export function rowFields(row: CheckResult): RowFields {
  if (row.kind === 'LLPIN') {
    return {
      kind: LLPIN_FIELDS.kind,
      listed: LLPIN_FIELDS.listed,
      state: LLPIN_FIELDS.state,
      registrar: '',
      year: LLPIN_FIELDS.year,
      type: LLPIN_FIELDS.type,
      typeFull: LLPIN_FIELDS.type,
    }
  }

  const d = row.decoded
  return {
    kind: row.kind === 'CIN' ? 'Company' : '',
    listed: d.listing?.label ?? '',
    state: d.state?.name ?? '',
    registrar: d.state?.registrar ?? '',
    year: d.year === undefined ? '' : String(d.year),
    type: d.type?.short ?? '',
    typeFull: d.type?.full ?? '',
  }
}
