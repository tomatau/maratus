import type { MouseEvent } from 'react'
import { describe, expect, mock, test } from 'bun:test'
import { preventNativeChange } from './index'

function createClickEvent() {
  return { preventDefault: mock() } as unknown as MouseEvent<never>
}

describe(preventNativeChange, () => {
  test("PRD-020 keeps the consumer's onClick and cancels the click while readonly", () => {
    const onClick = mock()
    const event = createClickEvent()

    preventNativeChange(
      { onClick },
      { disabledState: 'enabled', isReadOnly: true },
    ).onClick?.(event)

    expect(onClick).toHaveBeenCalledWith(event)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  test("PRD-021 drops the consumer's onClick and cancels the click while focusable disabled", () => {
    const onClick = mock()
    const event = createClickEvent()

    preventNativeChange(
      { onClick },
      { disabledState: 'focusableDisabled', isReadOnly: false },
    ).onClick?.(event)

    expect(onClick).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalled()
  })

  for (const disabledState of ['disabled', 'enabled'] as const) {
    test(`PRD-022 returns the same props object while ${disabledState} and not readonly`, () => {
      const props = { onChange: mock(), onClick: mock() }

      expect(
        preventNativeChange(props, { disabledState, isReadOnly: false }),
      ).toBe(props)
    })
  }
})
