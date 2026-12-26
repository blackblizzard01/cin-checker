import { describe, expect, it } from 'vitest'
import { checkInput } from './check'
import { toCsv, toTsv } from './csv'

describe('toCsv', () => {
  it('writes a header and one line per row', () => {
    const lines = toCsv(checkInput('L17110MH1973PLC019786\nAAA-1234').rows).split('\r\n')
    expect(lines[0]).toBe('Line,Input,Number,Result,Company or LLP,Listed,State,Registrar,Year,Company type,Problems,Same as line')
    expect(lines[1]).toBe('1,L17110MH1973PLC019786,L17110MH1973PLC019786,Valid format,Company,Listed,Maharashtra,,1973,Public limited company,,')
    expect(lines[2]).toBe('2,AAA-1234,AAA-1234,Valid format,LLP,Not applicable,Not in an LLPIN,,Not in an LLPIN,Limited liability partnership,,')
  })

  it('stops Excel running formulas', () => {
    const lines = toCsv(checkInput('=HYPERLINK("x")\n+1\n@SUM\n-5').rows).split('\r\n')
    expect(lines[1]).toContain(`,"'=HYPERLINK(""x"")",`)
    expect(lines[2]).toContain(",'+1,")
    expect(lines[3]).toContain(",'@SUM,")
    expect(lines[4]).toContain(",'-5,")
  })

  it('quotes cells with commas, quotes or line breaks', () => {
    const csv = toCsv(checkInput('ABCDE1234F').rows)
    expect(csv).toContain(',"This looks like a PAN, not a CIN or LLPIN.",')
  })
})

describe('toTsv', () => {
  it('uses tabs and defuses formulas', () => {
    const tsv = toTsv(checkInput('=1+1').rows)
    expect(tsv.split('\n')[1].split('\t')[1]).toBe("'=1+1")
  })
})
