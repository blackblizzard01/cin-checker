// Turns pasted text into one entry per number. Cleaning rules: CIN_SPEC.md section 7.

// Past this, the page says the list was cut short rather than freezing the browser.
export const MAX_ROWS = 10_000

export interface Entry {
  index: number // 1, 2, 3… in input order with blank lines skipped: the number the page shows
  line: number // 1-based line in the box, so a fix lands in the right place
  column: number // 0-based cell on that line, for lines holding several numbers
  original: string
  cleaned: string
}

export interface ParsedInput {
  entries: Entry[]
  truncated: boolean
}

const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/g
const ODD_SPACES = /[\u00A0\u2007\u202F]/g
const WRAPPING_QUOTES = /^["'`\u2018\u2019\u201C\u201D]+|["'`\u2018\u2019\u201C\u201D]+$/g
// Only when followed by a space, so a number that happens to start with "1." is left alone.
const LIST_MARKER = /^(?:\d+[.)]|[-\u2022*])\s+/
const LABEL = /^(?:CIN|LLPIN)\s*:\s*/i
// Includes the dash characters word processors substitute for a hyphen.
const INNER_SEPARATORS = /[\s./\-\u2010-\u2015]/g
const TOKEN_SEPARATORS = /[\t,;]/
// Same separators, captured, so a line can be split and rejoined unchanged.
const TOKEN_SEPARATORS_KEPT = /([\t,;])/

export function cleanToken(token: string): string {
  let s = token.replace(ZERO_WIDTH, '').replace(ODD_SPACES, ' ').trim()
  s = s.replace(WRAPPING_QUOTES, '').trim()
  s = s.replace(LIST_MARKER, '')
  s = s.replace(LABEL, '')
  // Quotes can also sit after a marker or label, as in: 1. "CIN: L17110..."
  s = s.replace(WRAPPING_QUOTES, '')
  s = s.replace(LABEL, '')
  // O/0 and I/1 are deliberately not swapped here: check.ts reports them instead.
  return s.toUpperCase().replace(INNER_SEPARATORS, '')
}

// Swaps one number in the pasted text for its corrected form and leaves the rest as typed.
export function applyFix(text: string, line: number, column: number, original: string, fix: string): string {
  // The capture groups keep each line break and separator, so the text rejoins exactly.
  // Separators sit at the odd positions, which is why the indexes are doubled.
  const lines = text.split(/(\r\n|\r|\n)/)
  const lineAt = (line - 1) * 2
  if (lineAt < 0 || lineAt >= lines.length) return text

  const cells = lines[lineAt].split(TOKEN_SEPARATORS_KEPT)
  const cellAt = column * 2
  // If the box changed since it was checked, do nothing rather than edit the wrong number.
  if (cellAt >= cells.length || !cells[cellAt].includes(original)) return text

  cells[cellAt] = cells[cellAt].replace(original, fix)
  lines[lineAt] = cells.join('')
  return lines.join('')
}

export function parseInput(text: string): ParsedInput {
  const entries: Entry[] = []
  const lines = text.split(/\r\n|\r|\n/)

  for (let i = 0; i < lines.length; i++) {
    // Tabs, commas and semicolons let a pasted spreadsheet row work.
    const tokens = lines[i].split(TOKEN_SEPARATORS)
    for (let column = 0; column < tokens.length; column++) {
      const cleaned = cleanToken(tokens[column])
      if (cleaned === '') continue
      if (entries.length === MAX_ROWS) return { entries, truncated: true }
      entries.push({ index: entries.length + 1, line: i + 1, column, original: tokens[column].trim(), cleaned })
    }
  }

  return { entries, truncated: false }
}
