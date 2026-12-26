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
    expect(cleanToken('​L17110MH1973 PLC019786﻿')).toBe('L17110MH1973PLC019786')
  })

  it('removes wrapping quotes', () => {
    expect(cleanToken('"L17110MH1973PLC019786"')).toBe('L17110MH1973PLC019786')
    expect(cleanToken('“AAA-1234”')).toBe('AAA1234')
  })

  it('removes list markers followed by a space', () => {
    expect(cleanToken('1. L17110MH1973PLC019786')).toBe('L17110MH1973PLC019786')
    expect(cleanToken('2) AAA-1234')).toBe('AAA1234')
    expect(cleanToken('- AAA-1234')).toBe('AAA1234')
    expect(cleanToken('• AAA-1234')).toBe('AAA1234')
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
  it('replaces only the number on that line and keeps line endings', () => {
    const text = 'AAA-1234\r\n1. L17110MH1973PLCO19786, AAA-1234\r\nL17110MH1973PLCO19786'
    expect(applyFix(text, 2, 'L17110MH1973PLCO19786', 'L17110MH1973PLC019786')).toBe(
      'AAA-1234\r\n1. L17110MH1973PLC019786, AAA-1234\r\nL17110MH1973PLCO19786',
    )
  })

  it('leaves the text alone if the line has changed', () => {
    expect(applyFix('AAA-1234', 1, 'BBB-123', 'BBB-1230')).toBe('AAA-1234')
    expect(applyFix('AAA-1234', 5, 'AAA-1234', 'x')).toBe('AAA-1234')
  })
})

describe('parseInput', () => {
  it('returns nothing for empty input or only blank lines', () => {
    expect(parseInput('').entries).toEqual([])
    expect(parseInput('\n  \n\t\n').entries).toEqual([])
  })

  it('keeps the original line number and skips blank lines', () => {
    const { entries } = parseInput('L17110MH1973PLC019786\n\n  AAA-1234  ')
    expect(entries).toEqual([
      { line: 1, original: 'L17110MH1973PLC019786', cleaned: 'L17110MH1973PLC019786' },
      { line: 3, original: 'AAA-1234', cleaned: 'AAA1234' },
    ])
  })

  it('splits a pasted spreadsheet row on tabs, commas and semicolons', () => {
    const { entries } = parseInput('L17110MH1973PLC019786\tAAA-1234,BBB-2345;\r\nCCC-3456,')
    expect(entries.map((e) => [e.line, e.cleaned])).toEqual([
      [1, 'L17110MH1973PLC019786'],
      [1, 'AAA1234'],
      [1, 'BBB2345'],
      [2, 'CCC3456'],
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
