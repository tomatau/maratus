import { describe, expect, test } from 'bun:test'
import { getDisabledState } from './index'

describe(getDisabledState, () => {
  for (const disabledBehavior of ['focusable', 'native'] as const) {
    test(`PRD-018 resolves an enabled control as enabled with ${disabledBehavior}`, () => {
      expect(getDisabledState({ disabled: false, disabledBehavior })).toBe(
        'enabled',
      )
    })
  }

  test('PRD-019 resolves a disabled control by its disabledBehavior', () => {
    expect(
      getDisabledState({ disabled: true, disabledBehavior: 'native' }),
    ).toBe('disabled')
    expect(
      getDisabledState({ disabled: true, disabledBehavior: 'focusable' }),
    ).toBe('focusableDisabled')
  })
})
