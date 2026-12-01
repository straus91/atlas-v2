// The comparison page: two charts with the same rows, in the same order, to one measure.
import { describe, expect, it } from 'vitest'
import { gain, pairRows } from '../src/compare.ts'
import { wrap } from '../src/Figures.tsx'

describe('a pair of charts', () => {
  it('shows the right side’s top rows on both sides, with 0 where the left has no cards', () => {
    const left: [string, number][] = [['MR', 40], ['CT', 30]]
    const right: [string, number][] = [['CT', 90], ['MR', 70], ['US', 12], ['PET', 4]]
    expect(pairRows(left, right, 3)).toEqual({
      left: [['CT', 30], ['MR', 40], ['US', 0]],
      right: [['CT', 90], ['MR', 70], ['US', 12]],
      longest: 90,
      more: 1,
    })
    expect(pairRows([], [], 10)).toEqual({ left: [], right: [], longest: 1, more: 0 })
  })

  it('breaks a long label into lines for a picture, and cuts what still does not fit', () => {
    expect(wrap('MRI', 200, 20)).toEqual(['MRI'])
    expect(wrap('Radiology: Artificial Intelligence', 230, 20)).toEqual(['Radiology: Artificial', 'Intelligence'])
    expect(wrap('Proceedings of the AAAI Conference on Artificial Intelligence', 180, 20)).toEqual(['Proceedings of', 'the AAAI…'])
  })

  it('says the difference in a few characters', () => {
    expect([gain(30, 90), gain(5, 5), gain(7, 4)]).toEqual(['+60', '', '−3'])
  })
})
