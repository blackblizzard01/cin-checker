// The "Copy fixed list" text: every row in input order, with suggested fixes applied.

import type { CheckResult } from './check'

export interface FixedList {
  text: string
  fixed: number
}

export function hasFixes(rows: CheckResult[]): boolean {
  return rows.some((row) => row.problems.some((p) => p.fix))
}

// Rows without a fix are copied exactly as pasted, so nothing changes behind the person's back.
export function fixedList(rows: CheckResult[]): FixedList {
  let fixed = 0
  const lines = rows.map((row) => {
    const fix = row.problems.find((p) => p.fix)?.fix
    if (fix === undefined) return row.original
    fixed++
    return fix
  })
  return { text: lines.join('\n'), fixed }
}
