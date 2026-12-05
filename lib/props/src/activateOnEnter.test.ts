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
      {
        onClick: mock(),
        onMouseDown: mock(),
        onPointerDown: mock(),
        onTouchStart: mock(),
      },
      { isSuppressed: true },
    )

    expect(props).not.toHaveProperty('onClick')
    expect(props).not.toHaveProperty('onMouseDown')
    expect(props).not.toHaveProperty('onPointerDown')
    expect(props).not.toHaveProperty('onTouchStart')
  })

  for (const phase of ['onKeyDown', 'onKeyUp'] as const) {
    test(`PRD-025 cancels Enter and skips the consumer's ${phase} when suppressed`, () => {
      const consumer = mock()
      const { click, event } = createKeyEvent('Enter')

      activateOnEnter({ [phase]: consumer }, { isSuppressed: true })[phase]?.(
        event,
      )

      expect(event.defaultPrevented).toBe(true)
      expect(consumer).not.toHaveBeenCalled()
      expect(click).not.toHaveBeenCalled()
    })

    test(`PRD-025 cancels Enter without a consumer ${phase} when suppressed`, () => {
      const { click, event } = createKeyEvent('Enter')

      activateOnEnter({}, { isSuppressed: true })[phase]?.(event)

      expect(event.defaultPrevented).toBe(true)
      expect(click).not.toHaveBeenCalled()
    })

    test(`PRD-025 forwards non-Enter keys to ${phase} with defaults intact when suppressed`, () => {
      const consumer = mock()
      const props = activateOnEnter(
        { [phase]: consumer },
        { isSuppressed: true },
      )

      for (const key of [' ', 'Tab', 'ArrowDown']) {
        const { click, event } = createKeyEvent(key)

        props[phase]?.(event)

        expect(consumer).toHaveBeenLastCalledWith(event)
        expect(event.defaultPrevented).toBe(false)
        expect(click).not.toHaveBeenCalled()
      }
    })
  }
})
