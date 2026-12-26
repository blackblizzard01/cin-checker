import { describe, expect, it } from 'vitest'
import { applyFix, cleanToken, MAX_ROWS, parseInput } from './parse'

describe('cleanToken', () => {
  it('trims and uppercases', () => {
    expect(cleanToken('  l17110mh1973plc019786  ')).toBe('L17110MH1973PLC019786')
  })

  it('removes spaces, hyphens, dots and slashes inside a number', () => {
    expect(cleanToken('L 17110-MH.1973/PLC 019786')).toBe('L17110MH1973PLC019786')
    expect(cleanToken('AAA-1234')).toBe('AAA1234')
  })

  it('removes zero-width and non-breaking spaces', () => {
    expect(cleanToken('\u200BL17110MH1973\u00A0PLC019786\uFEFF')).toBe('L17110MH1973PLC019786')
  })

  it('removes wrapping quotes', () => {
    expect(cleanToken('"L17110MH1973PLC019786"')).toBe('L17110MH1973PLC019786')
    expect(cleanToken('\u201CAAA-1234\u201D')).toBe('AAA1234')
  })

  it('removes list markers followed by a space', () => {
    expect(cleanToken('1. L17110MH1973PLC019786')).toBe('L17110MH1973PLC019786')
    expect(cleanToken('2) AAA-1234')).toBe('AAA1234')
    expect(cleanToken('- AAA-1234')).toBe('AAA1234')
    expect(cleanToken('\u2022 AAA-1234')).toBe('AAA1234')
  })

  it('removes a leading CIN: or LLPIN: label', () => {
    expect(cleanToken('CIN: L17110MH1973PLC019786')).toBe('L17110MH1973PLC019786')
    expect(cleanToken('llpin:AAA-1234')).toBe('AAA1234')
    expect(cleanToken('1. "CIN: L17110MH1973PLC019786"')).toBe('L17110MH1973PLC019786')
  })

  it('does not swap O for 0 or I for 1', () => {
    expect(cleanToken('L17110MH1973PLCO19786')).toBe('L17110MH1973PLCO19786')
  })
})

describe('applyFix', () => {
  const BAD = 'L17110MH1973PLCO19786'
  const GOOD = 'L17110MH1973PLC019786'

  it('replaces only the number on that line and keeps line endings', () => {
    const text = `AAA-1234\r\n1. ${BAD}, AAA-1234\r\n${BAD}`
    expect(applyFix(text, 2, 0, BAD, GOOD)).toBe(`AAA-1234\r\n1. ${GOOD}, AAA-1234\r\n${BAD}`)
  })

  it('finds the right line when there are blank lines', () => {
    expect(applyFix(`AAA-1234\n\n\n${BAD}`, 4, 0, BAD, GOOD)).toBe(`AAA-1234\n\n\n${GOOD}`)
  })

  it('fixes the right cell when one line holds the same number twice', () => {
    expect(applyFix(`${BAD}, AAA-1234;${BAD}`, 1, 2, BAD, GOOD)).toBe(`${BAD}, AAA-1234;${GOOD}`)
    expect(applyFix(`${BAD}\t${BAD}`, 1, 0, BAD, GOOD)).toBe(`${GOOD}\t${BAD}`)
  })

  it('leaves the text alone if the box has changed', () => {
    expect(applyFix('AAA-1234', 1, 0, 'BBB-123', 'BBB-1230')).toBe('AAA-1234')
    expect(applyFix('AAA-1234', 5, 0, 'AAA-1234', 'x')).toBe('AAA-1234')
    expect(applyFix('AAA-1234', 1, 3, 'AAA-1234', 'x')).toBe('AAA-1234')
  })
})

describe('parseInput', () => {
  it('returns nothing for empty input or only blank lines', () => {
    expect(parseInput('').entries).toEqual([])
    expect(parseInput('\n  \n\t\n').entries).toEqual([])
  })

  it('numbers results 1, 2, 3 with no gaps for blank lines, and remembers where each sits', () => {
    const { entries } = parseInput('L17110MH1973PLC019786\n\n  AAA-1234  ')
    expect(entries).toEqual([
      { index: 1, line: 1, column: 0, original: 'L17110MH1973PLC019786', cleaned: 'L17110MH1973PLC019786' },
      { index: 2, line: 3, column: 0, original: 'AAA-1234', cleaned: 'AAA1234' },
    ])
  })

  it('splits a pasted spreadsheet row on tabs, commas and semicolons', () => {
    const { entries } = parseInput('L17110MH1973PLC019786\tAAA-1234,BBB-2345;\r\nCCC-3456,')
    expect(entries.map((e) => [e.index, e.line, e.column, e.cleaned])).toEqual([
      [1, 1, 0, 'L17110MH1973PLC019786'],
      [2, 1, 1, 'AAA1234'],
      [3, 1, 2, 'BBB2345'],
      [4, 2, 0, 'CCC3456'],
    ])
  })

  it(`stops after ${MAX_ROWS} rows and says so`, () => {
    const many = Array.from({ length: MAX_ROWS + 5 }, () => 'AAA-1234').join('\n')
    const result = parseInput(many)
    expect(result.entries).toHaveLength(MAX_ROWS)
    expect(result.truncated).toBe(true)

    const exact = Array.from({ length: MAX_ROWS }, () => 'AAA-1234').join('\n')
    expect(parseInput(exact).truncated).toBe(false)
  })
})
