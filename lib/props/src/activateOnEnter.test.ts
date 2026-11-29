import type { KeyboardEvent } from 'react'
import { describe, expect, mock, test } from 'bun:test'
import { activateOnEnter } from './index'

function createKeyEvent(key: string, calls: string[] = []) {
  const click = mock(() => calls.push('click'))
  const state = { defaultPrevented: false }
  const preventDefault = mock(() => {
    calls.push('preventDefault')
    state.defaultPrevented = true
  })
  const event = {
    currentTarget: { click },
    get defaultPrevented() {
      return state.defaultPrevented
    },
    key,
    preventDefault,
  } as unknown as KeyboardEvent<never>

  return { click, event }
}

describe(activateOnEnter, () => {
  test('PRD-024 calls onKeyDown, then clicks on Enter, when not suppressed', () => {
    const calls: string[] = []
    const { event } = createKeyEvent('Enter', calls)
    const onKeyDown = mock(() => calls.push('onKeyDown'))

    activateOnEnter({ onKeyDown }, { isSuppressed: false }).onKeyDown?.(event)

    expect(calls).toEqual(['onKeyDown', 'preventDefault', 'click'])
  })

  test('PRD-024 skips the click when onKeyDown prevents default', () => {
    const { click, event } = createKeyEvent('Enter')
    const onKeyDown = mock((keyEvent: KeyboardEvent<never>) =>
      keyEvent.preventDefault(),
    )

    activateOnEnter({ onKeyDown }, { isSuppressed: false }).onKeyDown?.(event)

    expect(click).not.toHaveBeenCalled()
  })

  test('PRD-024 clicks on Enter without an onKeyDown, but not on other keys', () => {
    const enter = createKeyEvent('Enter')
    const others = [createKeyEvent(' '), createKeyEvent('ArrowDown')]
    const { onKeyDown } = activateOnEnter({}, { isSuppressed: false })

    onKeyDown?.(enter.event)
    for (const other of others) onKeyDown?.(other.event)

    expect(enter.click).toHaveBeenCalled()
    for (const other of others) expect(other.click).not.toHaveBeenCalled()
  })

  test("PRD-025 drops the consumer's pointer activation when suppressed", () => {
    const props: object = activateOnEnter(
      { onClick: mock() },
      { isSuppressed: true },
    )

    expect(props).not.toHaveProperty('onClick')
  })

  test("PRD-025 skips the consumer's Enter handler and makes no click when suppressed", () => {
    const onKeyDown = mock()
    const { click, event } = createKeyEvent('Enter')

    activateOnEnter({ onKeyDown }, { isSuppressed: true }).onKeyDown?.(event)

    expect(onKeyDown).not.toHaveBeenCalled()
    expect(click).not.toHaveBeenCalled()
  })

  test('PRD-025 makes no click on Enter without a consumer handler when suppressed', () => {
    const { click, event } = createKeyEvent('Enter')

    activateOnEnter({}, { isSuppressed: true }).onKeyDown?.(event)

    expect(click).not.toHaveBeenCalled()
  })
})
