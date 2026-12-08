import { describe, expect, it } from 'vitest'
import { pickAnimal, praise } from './reward'

describe('pickAnimal', () => {
  it('30回続けて、違う動物が出る', () => {
    const emojis = Array.from({ length: 30 }, (_, i) => pickAnimal(i + 1).emoji)
    expect(new Set(emojis).size).toBe(30)
  })

  it('全部出たら最初に戻る', () => {
    expect(pickAnimal(31)).toEqual(pickAnimal(1))
  })
})

describe('praise', () => {
  it.each([
    [1, 'はじめての完了！おめでとう！'],
    [2, 'よく頑張ってるね！'],
    [5, 'すごい！その調子！'],
    [10, 'ついに10個！お祝いだね！'],
    [11, 'とってもすごい！'],
    [31, 'すごすぎる！頼もしい！'],
    [51, 'もう達人だね！'],
  ])('%i個目の言葉', (total, message) => {
    expect(praise(total)).toBe(message)
  })
})
