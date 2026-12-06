import { describe, expect, it } from 'vitest'
import { oneTimeCents } from './business'

describe('oneTimeCents', () => {
  it('is $60 for 1–3 dogs cleaned recently', () => {
    expect(oneTimeCents(1, 'under_2_weeks')).toBe(6000)
    expect(oneTimeCents(3, 'under_2_weeks')).toBe(6000)
  })
  it('adds $10 for each dog after 3, plus the time fee once', () => {
    expect(oneTimeCents(5, '1_2_months')).toBe(6000 + 2000 + 3000)
    expect(oneTimeCents(12, 'over_2_months')).toBe(20000)
  })
})
