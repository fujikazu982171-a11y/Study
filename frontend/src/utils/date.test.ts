import { describe, expect, it } from 'vitest'
import { formatDue, isOverdue, toDateString } from './date'

const today = new Date(2026, 11, 7) // 2026-12-07

describe('toDateString', () => {
  it('月と日を0埋めして yyyy-MM-dd にする', () => {
    expect(toDateString(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('formatDue', () => {
  it('今年の期限は年を付けない', () => {
    expect(formatDue('2026-12-10', today)).toBe('期限 12/10')
  })
  it('月日は0埋めしない', () => {
    expect(formatDue('2026-01-05', today)).toBe('期限 1/5')
  })
  it('今年でない期限は年を付ける', () => {
    expect(formatDue('2025-12-10', today)).toBe('期限 2025/12/10')
    expect(formatDue('2027-01-02', today)).toBe('期限 2027/1/2')
  })
})

describe('isOverdue', () => {
  it('昨日までは期限切れ', () => {
    expect(isOverdue('2026-12-06', today)).toBe(true)
  })
  it('今日は期限切れではない', () => {
    expect(isOverdue('2026-12-07', today)).toBe(false)
  })
  it('明日以降は期限切れではない', () => {
    expect(isOverdue('2026-12-08', today)).toBe(false)
  })
  it('年をまたいでも判定できる', () => {
    expect(isOverdue('2025-12-31', today)).toBe(true)
    expect(isOverdue('2027-01-01', today)).toBe(false)
  })
})
