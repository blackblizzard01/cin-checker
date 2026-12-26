// Validation rules: CIN_SPEC.md. A CIN has no check digit, so "valid" means
// "well formed", never "this company exists".

import { COMPANY_TYPES, LISTING, PRIVATE_TYPES, STATE_LOOKALIKES, STATES } from './codes'
import { parseInput } from './parse'

export type Kind = 'CIN' | 'LLPIN' | 'unknown'
export type Verdict = 'valid' | 'check' | 'invalid'
export type Part = 'listing' | 'industry' | 'state' | 'year' | 'type' | 'registration' | 'number'

export interface Problem {
  part: Part
  severity: 'check' | 'invalid'
  message: string
  positions?: number[] // 0-based indexes into `cleaned`, for highlighting the wrong characters
  fix?: string // the corrected number, offered only when it would pass
}

export interface Decoded {
  listing?: { code: string; label: string }
  industry?: string // raw digits only: NIC editions disagree on what they mean
  state?: { code: string; name: string; registrar?: string }
  year?: number
  type?: { code: string; short: string; full: string }
  registration?: string
}

export interface CheckResult {
  index: number // what the page shows: 1, 2, 3… with no gaps
  line: number // where it sits in the box, for fixes
  column: number
  original: string
  cleaned: string
  display: string // LLPINs get their hyphen back
  kind: Kind
  verdict: Verdict
  problems: Problem[]
  decoded: Decoded
  duplicateOf: number | null // index of the first copy of this number
}

export interface CheckOutput {
  rows: CheckResult[]
  truncated: boolean
}

interface Outcome {
  kind: Kind
  problems: Problem[]
  decoded: Decoded
}

const LLPIN = /^[A-Z]{3}\d{4}$/
const LLPIN_WRONG_DIGITS = /^[A-Z]{3}\d+$/
// An LLPIN where a letter and a digit may have been mixed up (O/0, I/1).
const LLPIN_MIXUP = /^[A-Z01]{3}[\dOI]{4}$/
// Finds the six CIN parts even when one is too short or too long (section 8).
const CIN_LOOSE = /^([A-Z])(\d*)([A-Z]{2})(\d*)([A-Z]{3})(\d*)$/
const CIN_LENGTH = 21
const CIN_PART_LENGTHS = [1, 5, 2, 4, 3, 6]

const OTHER_IDS = [
  { pattern: /^[A-Z]{5}\d{4}[A-Z]$/, message: 'This looks like a PAN, not a CIN or LLPIN.' },
  { pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]{3}$/, message: 'This looks like a GSTIN, not a CIN or LLPIN.' },
  { pattern: /^\d{8}$/, message: "This looks like a director's DIN, not a CIN or LLPIN." },
  { pattern: /^F\d{5}$/, message: 'This looks like an FCRN, the number for foreign companies.' },
]

const NOT_RECOGNISED = 'Not a CIN or LLPIN. A CIN has 21 characters; an LLPIN has 3 letters and 4 digits.'

const LISTED_PRIVATE =
  'Marked as listed, but this is a private company type. Private companies do not normally list their shares.'

export function checkInput(text: string, currentYear = new Date().getFullYear()): CheckOutput {
  const { entries, truncated } = parseInput(text)
  const firstIndex = new Map<string, number>()

  const rows = entries.map((entry): CheckResult => {
    const outcome = checkNumber(entry.cleaned, currentYear)
    const duplicateOf = firstIndex.get(entry.cleaned) ?? null
    if (duplicateOf === null) firstIndex.set(entry.cleaned, entry.index)

    return {
      ...entry,
      display: displayFor(entry.cleaned, outcome.kind),
      kind: outcome.kind,
      verdict: verdictFor(outcome.problems),
      problems: outcome.problems,
      decoded: outcome.decoded,
      duplicateOf,
    }
  })

  return { rows, truncated }
}

// Checks a single number, typed or pasted. Handy for tests and the "one number" view.
export function checkOne(text: string, currentYear = new Date().getFullYear()): CheckResult {
  const { rows } = checkInput(text, currentYear)
  return rows[0]
}

function checkNumber(n: string, currentYear: number): Outcome {
  if (LLPIN.test(n)) return { kind: 'LLPIN', problems: [], decoded: {} }

  for (const id of OTHER_IDS) {
    if (id.pattern.test(n)) return notRecognised(id.message)
  }

  if (LLPIN_WRONG_DIGITS.test(n)) {
    const digits = n.length - 3
    return {
      kind: 'LLPIN',
      problems: [invalid('number', `This looks like an LLPIN, but has ${plural(digits, 'digit')}. It needs 4.`)],
      decoded: {},
    }
  }

  const parts = splitCin(n)
  if (parts) return checkCin(n, parts, currentYear)

  if (LLPIN_MIXUP.test(n)) {
    const problems: Problem[] = []
    const mixups: Problem[] = []
    letterPart(problems, mixups, 'number', 'Letters', n.slice(0, 3), 0, 3)
    digitPart(problems, mixups, 'number', 'Digits', n.slice(3), 3, 4)
    offerFix(n, mixups, currentYear)
    return { kind: 'LLPIN', problems, decoded: {} }
  }

  // Starts like a CIN and is close to its length: counting characters is the best we can say.
  if (/^[LU]/.test(n) && Math.abs(n.length - CIN_LENGTH) <= 4) {
    return {
      kind: 'CIN',
      problems: [invalid('number', `This has ${n.length} characters. A CIN has ${CIN_LENGTH}.`)],
      decoded: {},
    }
  }

  return notRecognised(NOT_RECOGNISED)
}

// The six parts of a CIN, in order, even when one is too short or too long.
// Null when the text is not CIN-shaped. The page uses this for the breakdown too.
export function splitCin(n: string): string[] | null {
  const loose = CIN_LOOSE.exec(n)
  if (loose) return loose.slice(1)

  // Right length but the loose pattern failed: a letter is where a digit should be, or the
  // reverse. Cut at the fixed positions so each part can say what is wrong with it.
  if (n.length === CIN_LENGTH) {
    const parts: string[] = []
    let at = 0
    for (const length of CIN_PART_LENGTHS) {
      parts.push(n.slice(at, at + length))
      at += length
    }
    return parts
  }

  return null
}

function checkCin(n: string, parts: string[], currentYear: number): Outcome {
  const [listing, industry, state, year, type, registration] = parts
  const starts: number[] = []
  let at = 0
  for (const part of parts) {
    starts.push(at)
    at += part.length
  }

  const problems: Problem[] = []
  const mixups: Problem[] = []
  const decoded: Decoded = {}

  if (Object.hasOwn(LISTING, listing)) {
    decoded.listing = { code: listing, label: LISTING[listing] }
  } else {
    problems.push(invalid('listing', `Starts with ${listing}. A CIN starts with L (listed) or U (unlisted).`, [0]))
  }

  if (digitPart(problems, mixups, 'industry', 'Industry code', industry, starts[1], 5)) {
    decoded.industry = industry
  }

  if (letterPart(problems, mixups, 'state', 'State code', state, starts[2], 2)) {
    const positions = range(starts[2], 2)
    if (Object.hasOwn(STATES, state)) {
      decoded.state = { code: state, ...STATES[state] }
    } else if (Object.hasOwn(STATE_LOOKALIKES, state)) {
      const lookalike = STATE_LOOKALIKES[state]
      decoded.state = { code: state, name: lookalike.name }
      problems.push(check('state', lookalike.message, positions))
    } else {
      problems.push(invalid('state', `${state} is not a state code we recognise.`, positions))
    }
  }

  if (digitPart(problems, mixups, 'year', 'Year', year, starts[3], 4)) {
    const value = Number(year)
    const positions = range(starts[3], 4)
    if (value > currentYear) {
      problems.push(invalid('year', `Year ${year} is in the future.`, positions))
    } else {
      decoded.year = value
      if (value < 1850) problems.push(check('year', `Year ${year} is before 1850, which is unusual.`, positions))
    }
  }

  if (letterPart(problems, mixups, 'type', 'Company type', type, starts[4], 3)) {
    if (Object.hasOwn(COMPANY_TYPES, type)) {
      decoded.type = { code: type, ...COMPANY_TYPES[type] }
    } else {
      problems.push(invalid('type', `${type} is not a company type we recognise.`, range(starts[4], 3)))
    }
  }

  if (digitPart(problems, mixups, 'registration', 'Registration number', registration, starts[5], 6)) {
    decoded.registration = registration
  }

  // No check on OPC before 2013: an older private company can convert and keep its year.
  if (decoded.listing?.code === 'L' && decoded.type && PRIVATE_TYPES.has(decoded.type.code)) {
    problems.push(check('listing', LISTED_PRIVATE, [0, ...range(starts[4], 3)]))
  }

  offerFix(n, mixups, currentYear)
  return { kind: 'CIN', problems, decoded }
}

// Checks a part that should be all digits. Returns true if it is, at the right length.
function digitPart(
  problems: Problem[],
  mixups: Problem[],
  part: Part,
  name: string,
  value: string,
  start: number,
  expected: number,
): boolean {
  const found: Problem[] = []
  const others: number[] = []
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    if (ch >= '0' && ch <= '9') continue
    const pos = start + i
    if (ch === 'O') found.push(invalid(part, `Position ${pos + 1} is the letter O. Did you mean zero?`, [pos]))
    else if (ch === 'I') found.push(invalid(part, `Position ${pos + 1} is the letter I. Did you mean one?`, [pos]))
    else others.push(pos)
  }
  return finishPart(problems, mixups, found, others, part, name, value, start, expected, 'digit')
}

// Checks a part that should be all letters. Returns true if it is, at the right length.
function letterPart(
  problems: Problem[],
  mixups: Problem[],
  part: Part,
  name: string,
  value: string,
  start: number,
  expected: number,
): boolean {
  const found: Problem[] = []
  const others: number[] = []
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    if (ch >= 'A' && ch <= 'Z') continue
    const pos = start + i
    if (ch === '0') found.push(invalid(part, `Position ${pos + 1} is the digit 0. Did you mean the letter O?`, [pos]))
    else if (ch === '1') found.push(invalid(part, `Position ${pos + 1} is the digit 1. Did you mean the letter I?`, [pos]))
    else others.push(pos)
  }
  return finishPart(problems, mixups, found, others, part, name, value, start, expected, 'letter')
}

// Shared ending for digitPart and letterPart: records what was found, then checks the length.
function finishPart(
  problems: Problem[],
  mixups: Problem[],
  found: Problem[],
  others: number[],
  part: Part,
  name: string,
  value: string,
  start: number,
  expected: number,
  unit: 'digit' | 'letter',
): boolean {
  problems.push(...found)
  mixups.push(...found)

  if (others.length > 0) {
    problems.push(invalid(part, `${name} is ${value}. It needs ${expected} ${unit}s.`, others))
  }
  if (found.length > 0 || others.length > 0) return false

  if (value.length !== expected) {
    const leadingZero = part === 'registration' && value.length < expected ? ' A leading zero may be missing.' : ''
    problems.push(
      invalid(part, `${name} has ${plural(value.length, unit)}. It needs ${expected}.${leadingZero}`, range(start, value.length)),
    )
    return false
  }
  return true
}

// Swaps every O/0 and I/1 mix-up at once, and offers the result only if it would pass.
function offerFix(n: string, mixups: Problem[], currentYear: number): void {
  if (mixups.length === 0) return
  const chars = [...n]
  for (const problem of mixups) {
    const pos = problem.positions![0]
    chars[pos] = { O: '0', I: '1', '0': 'O', '1': 'I' }[chars[pos]] ?? chars[pos]
  }
  const candidate = chars.join('')
  if (verdictFor(checkNumber(candidate, currentYear).problems) !== 'invalid') {
    for (const problem of mixups) problem.fix = candidate
  }
}

function verdictFor(problems: Problem[]): Verdict {
  if (problems.some((p) => p.severity === 'invalid')) return 'invalid'
  if (problems.length > 0) return 'check'
  return 'valid'
}

function displayFor(cleaned: string, kind: Kind): string {
  if (kind === 'LLPIN' && cleaned.length > 3) return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`
  return cleaned
}

function notRecognised(message: string): Outcome {
  return { kind: 'unknown', problems: [invalid('number', message)], decoded: {} }
}

function invalid(part: Part, message: string, positions?: number[]): Problem {
  return positions ? { part, severity: 'invalid', message, positions } : { part, severity: 'invalid', message }
}

function check(part: Part, message: string, positions?: number[]): Problem {
  return positions ? { part, severity: 'check', message, positions } : { part, severity: 'check', message }
}

function range(start: number, length: number): number[] {
  return Array.from({ length }, (_, i) => start + i)
}

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`
}
