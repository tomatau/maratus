import { describe, expect, test } from 'bun:test'
import { getDisabledState } from './index'

describe(getDisabledState, () => {
  for (const disabledBehavior of ['focusable', 'native'] as const) {
    test(`PRD-018 resolves an enabled control as enabled with ${disabledBehavior}`, () => {
      expect(
        getDisabledState({
          disabled: false,
          disabledBehavior,
          isLoading: false,
        }),
      ).toBe('enabled')
    })
  }

  const DISABLED_CASES = [
    { disabled: true, isLoading: false, state: 'disabled' },
    { disabled: undefined, isLoading: true, state: 'loading' },
  ]

  for (const { disabled, isLoading, state } of DISABLED_CASES) {
    test(`PRD-019 resolves a ${state} control by its disabledBehavior`, () => {
      expect(
        getDisabledState({ disabled, disabledBehavior: 'native', isLoading }),
      ).toBe('disabled')
      expect(
        getDisabledState({
          disabled,
          disabledBehavior: 'focusable',
          isLoading,
        }),
      ).toBe('focusableDisabled')
    })
  }
})
