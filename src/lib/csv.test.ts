import { describe, expect, it } from 'vitest'
import { checkInput } from './check'
import { toCsv, toTsv } from './csv'

describe('toCsv', () => {
  it('writes a header and one line per row', () => {
    const lines = toCsv(checkInput('L17110MH1973PLC019786\nAAA-1234').rows).split('\r\n')
    expect(lines[0]).toBe(
      'No.,Number,Result,Problems,Suggested fix,Same as number,Company or LLP,Listed,State,Registrar,Year,' +
        'Company type,Industry code (NIC),State code,Type code,Registration number,As pasted',
    )
    expect(lines[1]).toBe(
      '1,L17110MH1973PLC019786,Valid format,,,,Company,Listed,Maharashtra,,1973,Public limited company,' +
        '17110,MH,PLC,019786,L17110MH1973PLC019786',
    )
    expect(lines[2]).toBe(
      '2,AAA-1234,Valid format,,,,LLP,Not applicable,Not in an LLPIN,,Not in an LLPIN,' +
        'Limited liability partnership,,,,,AAA-1234',
    )
  })

  it('puts problems and the suggested fix next to the number', () => {
    const line = toCsv(checkInput('L17110MH1973PLCO19786').rows).split('\r\n')[1]
    expect(line).toContain(',Invalid,Position 16 is the letter O. Did you mean zero?,L17110MH1973PLC019786,')
  })

  it('numbers rows with no gaps and marks duplicates by number', () => {
    const lines = toCsv(checkInput('AAA-1234\n\n\naaa1234').rows).split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[2].startsWith('2,AAA-1234,Valid format,,,1,')).toBe(true)
  })

  it('stops Excel running formulas', () => {
    const lines = toCsv(checkInput('=HYPERLINK("x")\n+1\n@SUM\n-5').rows).split('\r\n')
    expect(lines[1].endsWith(`,"'=HYPERLINK(""x"")"`)).toBe(true)
    expect(lines[2].endsWith(",'+1")).toBe(true)
    expect(lines[3].endsWith(",'@SUM")).toBe(true)
    expect(lines[4].endsWith(",'-5")).toBe(true)
  })

  it('quotes cells with commas, quotes or line breaks', () => {
    const csv = toCsv(checkInput('ABCDE1234F').rows)
    expect(csv).toContain(',"This looks like a PAN, not a CIN or LLPIN.",')
  })
})

describe('toTsv', () => {
  it('uses tabs and defuses formulas', () => {
    const tsv = toTsv(checkInput('=1+1').rows)
    expect(tsv.split('\n')[1].split('\t').at(-1)).toBe("'=1+1")
  })
})
