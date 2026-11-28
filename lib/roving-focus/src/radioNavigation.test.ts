import { describe, expect, test } from 'bun:test'
import { RADIO_NAVIGATION } from './index'

const COUNT = 3

describe('RADIO_NAVIGATION', () => {
  const CASES = [
    { from: 0, key: 'ArrowDown', to: 1 },
    { from: 2, key: 'ArrowDown', to: 0 },
    { from: 2, key: 'ArrowRight', to: 0 },
    { from: 1, key: 'ArrowUp', to: 0 },
    { from: 0, key: 'ArrowUp', to: 2 },
    { from: 0, key: 'ArrowLeft', to: 2 },
  ]

  for (const { from, key, to } of CASES) {
    test(`PRD-006 moves from ${from} to ${to} on ${key}, wrapping at the ends`, () => {
      expect(RADIO_NAVIGATION[key]?.(from, COUNT)).toBe(to)
    })
  }

  test('PRD-006 maps no other keys', () => {
    expect(Object.keys(RADIO_NAVIGATION).sort()).toEqual([
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
    ])
  })
})
