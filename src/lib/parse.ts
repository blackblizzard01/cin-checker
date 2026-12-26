// Turns pasted text into one entry per number. Cleaning rules: CIN_SPEC.md section 7.

// Past this, the page says the list was cut short rather than freezing the browser.
export const MAX_ROWS = 10_000

export interface Entry {
  line: number // 1-based line in the pasted text, so the UI can point back to it
  original: string
  cleaned: string
}

export interface ParsedInput {
  entries: Entry[]
  truncated: boolean
}

const ZERO_WIDTH = /[​-‍⁠﻿]/g
const ODD_SPACES = /[   ]/g
const WRAPPING_QUOTES = /^["'`‘’“”]+|["'`‘’“”]+$/g
// Only when followed by a space, so a number that happens to start with "1." is left alone.
const LIST_MARKER = /^(?:\d+[.)]|[-•*])\s+/
const LABEL = /^(?:CIN|LLPIN)\s*:\s*/i
// Includes the dash characters word processors substitute for a hyphen.
const INNER_SEPARATORS = /[\s./\-‐-―]/g
const TOKEN_SEPARATORS = /[\t,;]/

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
export function applyFix(text: string, line: number, original: string, fix: string): string {
  // The capture group keeps each line break, so \r\n endings survive the round trip.
  const pieces = text.split(/(\r\n|\r|\n)/)
  const index = (line - 1) * 2
  if (index < 0 || index >= pieces.length || !pieces[index].includes(original)) return text
  pieces[index] = pieces[index].replace(original, fix)
  return pieces.join('')
}

export function parseInput(text: string): ParsedInput {
  const entries: Entry[] = []
  const lines = text.split(/\r\n|\r|\n/)

  for (let i = 0; i < lines.length; i++) {
    // Tabs, commas and semicolons let a pasted spreadsheet row work.
    for (const token of lines[i].split(TOKEN_SEPARATORS)) {
      const cleaned = cleanToken(token)
      if (cleaned === '') continue
      if (entries.length === MAX_ROWS) return { entries, truncated: true }
      entries.push({ line: i + 1, original: token.trim(), cleaned })
    }
  }

  return { entries, truncated: false }
}
