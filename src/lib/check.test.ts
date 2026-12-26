import { describe, expect, it } from 'vitest'
import { checkInput, checkOne } from './check'

const messages = (n: string) => checkOne(n).problems.map((p) => p.message)

describe('real CINs (section 9)', () => {
  it('Reliance: listed, Maharashtra, 1973, public', () => {
    const r = checkOne('L17110MH1973PLC019786')
    expect(r.kind).toBe('CIN')
    expect(r.verdict).toBe('valid')
    expect(r.problems).toEqual([])
    expect(r.decoded).toEqual({
      listing: { code: 'L', label: 'Listed' },
      industry: '17110',
      state: { code: 'MH', name: 'Maharashtra' },
      year: 1973,
      type: { code: 'PLC', short: 'Public', full: 'Public limited company' },
      registration: '019786',
    })
  })

  it('listed, Karnataka, 1981, public', () => {
    const r = checkOne('L85110KA1981PLC013115')
    expect(r.verdict).toBe('valid')
    expect(r.decoded.state?.name).toBe('Karnataka')
    expect(r.decoded.year).toBe(1981)
    expect(r.decoded.type?.short).toBe('Public')
  })

  it('unlisted, Maharashtra (Pune), 1992, private foreign-owned', () => {
    const r = checkOne('U15549PN1992FTC065522')
    expect(r.verdict).toBe('valid')
    expect(r.decoded.listing?.label).toBe('Unlisted')
    expect(r.decoded.state).toEqual({ code: 'PN', name: 'Maharashtra', registrar: 'Pune' })
    expect(r.decoded.type?.short).toBe('Private, foreign-owned')
  })

  it('unlisted, Tamil Nadu, 2004, private', () => {
    const r = checkOne('U72200TN2004PTC053982')
    expect(r.verdict).toBe('valid')
    expect(r.decoded.state?.name).toBe('Tamil Nadu')
    expect(r.decoded.type?.short).toBe('Private')
  })
})

describe('made-up CINs (section 9)', () => {
  it('new Noida registrar code is valid', () => {
    const r = checkOne('U62011UW2026PTC200001')
    expect(r.verdict).toBe('valid')
    expect(r.decoded.state).toEqual({ code: 'UW', name: 'Uttar Pradesh', registrar: 'Uttar Pradesh-II, Noida' })
    expect(r.decoded.year).toBe(2026)
  })

  it('one-person company', () => {
    const r = checkOne('U62011KA2019OPC123456')
    expect(r.verdict).toBe('valid')
    expect(r.decoded.type?.short).toBe('One-person company')
  })

  it('OPC before 2013 is not flagged (section 5)', () => {
    const r = checkOne('U62011KA2005OPC123456')
    expect(r.verdict).toBe('valid')
    expect(r.problems).toEqual([])
  })

  it('central government company', () => {
    const r = checkOne('U40100DL2012GOI123456')
    expect(r.verdict).toBe('valid')
    expect(r.decoded.type?.short).toBe('Central government')
  })

  it('listed private company is "check"', () => {
    const r = checkOne('L62011KA2019PTC123456')
    expect(r.verdict).toBe('check')
    expect(messages('L62011KA2019PTC123456')).toEqual([
      'Marked as listed, but this is a private company type. Private companies do not normally list their shares.',
    ])
  })

  it('CG is "check", with the state still shown', () => {
    const r = checkOne('U62011CG2019PTC123456')
    expect(r.verdict).toBe('check')
    expect(r.problems[0].message).toBe('Chhattisgarh is normally CT in a CIN.')
    expect(r.decoded.state?.name).toBe('Chhattisgarh')
  })

  it('UK and LA are "check"', () => {
    expect(checkOne('U62011UK2019PTC123456').verdict).toBe('check')
    expect(messages('U62011UK2019PTC123456')).toEqual(['Uttarakhand is normally UR or UT in a CIN.'])
    expect(messages('U62011LA2019PTC123456')).toEqual(['Ladakh is normally LH in a CIN.'])
  })

  it('both codes for Odisha, Uttarakhand and Telangana are valid', () => {
    for (const code of ['OR', 'OD', 'UR', 'UT', 'TG', 'TS']) {
      expect(checkOne(`U62011${code}2019PTC123456`).verdict).toBe('valid')
    }
  })

  it('industry code 00000 is allowed', () => {
    expect(checkOne('U00000KA2019PTC123456').verdict).toBe('valid')
  })
})

describe('year', () => {
  it('a year in the future is invalid, using the clock', () => {
    const next = new Date().getFullYear() + 1
    expect(messages(`U62011KA${next}PTC123456`)).toEqual([`Year ${next} is in the future.`])
  })

  it('a year before 1850 is "check"', () => {
    const r = checkOne('U62011KA1849PTC123456')
    expect(r.verdict).toBe('check')
    expect(r.decoded.year).toBe(1849)
  })

  it('1850 itself is fine', () => {
    expect(checkOne('U62011KA1850PTC123456').verdict).toBe('valid')
  })
})

describe('error messages (section 8)', () => {
  const cases: [string, string][] = [
    ['L1711MH1973PLC019786', 'Industry code has 4 digits. It needs 5.'],
    ['L17110MH1973PLC19786', 'Registration number has 5 digits. It needs 6. A leading zero may be missing.'],
    ['X17110MH1973PLC019786', 'Starts with X. A CIN starts with L (listed) or U (unlisted).'],
    ['L17110XX1973PLC019786', 'XX is not a state code we recognise.'],
    ['L17110MH2093PLC019786', 'Year 2093 is in the future.'],
    ['L17110MH1973ABC019786', 'ABC is not a company type we recognise.'],
    ['L17110MH1973PLCO19786', 'Position 16 is the letter O. Did you mean zero?'],
    ['AAA-123', 'This looks like an LLPIN, but has 3 digits. It needs 4.'],
    ['ABCDE1234F', 'This looks like a PAN, not a CIN or LLPIN.'],
    ['27ABCDE1234F1Z5', 'This looks like a GSTIN, not a CIN or LLPIN.'],
    ['01234567', "This looks like a director's DIN, not a CIN or LLPIN."],
    ['F12345', 'This looks like an FCRN, the number for foreign companies.'],
    ['hello', 'Not a CIN or LLPIN. A CIN has 21 characters; an LLPIN has 3 letters and 4 digits.'],
  ]

  for (const [input, message] of cases) {
    it(input, () => {
      const r = checkInput(input).rows[0]
      expect(r.verdict).toBe('invalid')
      expect(r.problems.map((p) => p.message)).toEqual([message])
    })
  }

  it('still decodes the readable parts of a broken CIN', () => {
    const r = checkOne('L1711MH1973PLC019786')
    expect(r.decoded.industry).toBeUndefined()
    expect(r.decoded.state?.name).toBe('Maharashtra')
    expect(r.decoded.year).toBe(1973)
    expect(r.decoded.registration).toBe('019786')
  })

  it('lists every problem, not only the first', () => {
    expect(messages('X17110XX2093ABC019786')).toEqual([
      'Starts with X. A CIN starts with L (listed) or U (unlisted).',
      'XX is not a state code we recognise.',
      'Year 2093 is in the future.',
      'ABC is not a company type we recognise.',
    ])
  })

  it('marks the wrong characters for highlighting', () => {
    expect(checkOne('L17110MH1973PLCO19786').problems[0].positions).toEqual([15])
    expect(checkOne('L17110XX1973PLC019786').problems[0].positions).toEqual([6, 7])
  })

  it('names the short or long part when the length is wrong', () => {
    expect(messages('L17110MH19733PLC019786')).toEqual(['Year has 5 digits. It needs 4.'])
    expect(messages('LMH1973PLC019786')).toEqual(['Industry code has 0 digits. It needs 5.'])
  })

  it('falls back to a character count when the parts cannot be found', () => {
    expect(messages('L17110MH1973PL+019786X')).toEqual(['This has 22 characters. A CIN has 21.'])
  })
})

describe('O/0 and I/1 mix-ups', () => {
  it('offers the fix when the corrected number passes', () => {
    const r = checkOne('L17110MH1973PLCO19786')
    expect(r.problems[0].fix).toBe('L17110MH1973PLC019786')
  })

  it('handles I for 1 and 0 for O', () => {
    expect(messages('L1711OMH1973PLC0I9786')).toEqual([
      'Position 6 is the letter O. Did you mean zero?',
      'Position 17 is the letter I. Did you mean one?',
    ])
    expect(messages('U62011KA20190PC123456')).toEqual(['Position 13 is the digit 0. Did you mean the letter O?'])
    expect(checkOne('U62011KA20190PC123456').problems[0].fix).toBe('U62011KA2019OPC123456')
  })

  it('does not offer a fix when the corrected number would still be invalid', () => {
    const r = checkOne('L17110XX1973PLCO19786')
    expect(r.verdict).toBe('invalid')
    expect(r.problems.every((p) => p.fix === undefined)).toBe(true)
  })

  it('works for LLPINs too', () => {
    const r = checkOne('AAA12O4')
    expect(r.kind).toBe('LLPIN')
    expect(r.problems.map((p) => p.message)).toEqual(['Position 6 is the letter O. Did you mean zero?'])
    expect(r.problems[0].fix).toBe('AAA1204')
  })
})

describe('LLPIN (section 6)', () => {
  it('accepts with or without the hyphen, displays with it, and marks the duplicate', () => {
    const { rows } = checkInput('AAA-1234\naaa1234')
    expect(rows).toHaveLength(2)
    for (const r of rows) {
      expect(r.kind).toBe('LLPIN')
      expect(r.verdict).toBe('valid')
      expect(r.display).toBe('AAA-1234')
      expect(r.decoded).toEqual({})
    }
    expect(rows[0].duplicateOf).toBeNull()
    expect(rows[1].duplicateOf).toBe(1)
  })
})

describe('checkInput', () => {
  it('handles empty input and only blank lines', () => {
    expect(checkInput('')).toEqual({ rows: [], truncated: false })
    expect(checkInput('\n\n   \n')).toEqual({ rows: [], truncated: false })
  })

  it('keeps every row in input order', () => {
    const { rows } = checkInput('U72200TN2004PTC053982\nL17110MH1973PLC019786\nU72200TN2004PTC053982')
    expect(rows.map((r) => r.index)).toEqual([1, 2, 3])
    expect(rows.map((r) => r.duplicateOf)).toEqual([null, null, 1])
  })

  it('numbers past blank lines with no gaps, so the last number matches the count', () => {
    const { rows } = checkInput('U72200TN2004PTC053982\n\n\nL17110MH1973PLC019786\n\nU72200TN2004PTC053982')
    expect(rows.map((r) => r.index)).toEqual([1, 2, 3])
    expect(rows.map((r) => r.line)).toEqual([1, 4, 6])
    expect(rows.at(-1)?.index).toBe(rows.length)
  })

  it('marks duplicates by number, not by line', () => {
    const { rows } = checkInput('\n\nAAA-1234, BBB-2345\n\nbbb2345')
    expect(rows.map((r) => [r.index, r.duplicateOf])).toEqual([
      [1, null],
      [2, null],
      [3, 2],
    ])
  })

  it('keeps script tags as plain text', () => {
    const r = checkInput('<script>alert(1)</script>').rows[0]
    expect(r.original).toBe('<script>alert(1)</script>')
    expect(r.verdict).toBe('invalid')
    expect(r.kind).toBe('unknown')
  })

  it('copes with a 5,000-character line', () => {
    const long = 'A'.repeat(5000)
    const { rows } = checkInput(long)
    expect(rows).toHaveLength(1)
    expect(rows[0].original).toHaveLength(5000)
    expect(rows[0].verdict).toBe('invalid')
  })

  it('checks 10,000 lines in under 200 ms', () => {
    const samples = [
      'L17110MH1973PLC019786',
      'U15549PN1992FTC065522',
      'AAA-1234',
      'L17110MH1973PLCO19786',
      'L1711MH1973PLC019786',
      'hello',
    ]
    const text = Array.from({ length: 10_000 }, (_, i) => samples[i % samples.length]).join('\n')
    checkInput(text) // warm up the JIT so we time the code, not the first compile

    const start = performance.now()
    const { rows } = checkInput(text)
    const elapsed = performance.now() - start

    expect(rows).toHaveLength(10_000)
    expect(elapsed).toBeLessThan(200)
  })
})
