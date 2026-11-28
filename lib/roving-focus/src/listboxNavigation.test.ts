import { describe, expect, test } from 'bun:test'
import { LISTBOX_NAVIGATION } from './index'

const COUNT = 3

describe('LISTBOX_NAVIGATION', () => {
  const CASES = [
    { from: 0, key: 'ArrowDown', to: 1 },
    { from: 2, key: 'ArrowDown', to: 2 },
    { from: 1, key: 'ArrowUp', to: 0 },
    { from: 0, key: 'ArrowUp', to: 0 },
    { from: 2, key: 'Home', to: 0 },
    { from: 0, key: 'End', to: 2 },
  ]

  for (const { from, key, to } of CASES) {
    test(`PRD-007 moves from ${from} to ${to} on ${key}, stopping at the ends`, () => {
      expect(LISTBOX_NAVIGATION[key]?.(from, COUNT)).toBe(to)
    })
  }

  test('PRD-007 maps no other keys', () => {
    expect(Object.keys(LISTBOX_NAVIGATION).sort()).toEqual([
      'ArrowDown',
      'ArrowUp',
      'End',
      'Home',
    ])
  })
})
