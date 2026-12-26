import { describe, expect, it } from 'vitest'
import { checkInput } from './check'
import { fixedList, hasFixes } from './fixes'

describe('fixedList', () => {
  it('applies fixes, keeps everything else as pasted, in input order', () => {
    const { rows } = checkInput(
      ['L17110MH1973PLCO19786', 'aaa-1234', 'L1711MH1973PLC019786', 'U62011KA20190PC123456', 'hello'].join('\n'),
    )
    expect(fixedList(rows)).toEqual({
      text: ['L17110MH1973PLC019786', 'aaa-1234', 'L1711MH1973PLC019786', 'U62011KA2019OPC123456', 'hello'].join('\n'),
      fixed: 2,
    })
  })

  it('counts a number with two mix-ups as one fix', () => {
    const { rows } = checkInput('L1711OMH1973PLC0I9786')
    expect(fixedList(rows)).toEqual({ text: 'L17110MH1973PLC019786', fixed: 1 })
  })

  it('knows when there is nothing to fix', () => {
    expect(hasFixes(checkInput('L17110MH1973PLC019786\nL1711MH1973PLC019786').rows)).toBe(false)
    expect(hasFixes(checkInput('L17110MH1973PLCO19786').rows)).toBe(true)
  })
})
