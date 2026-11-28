import type { KeyboardEvent } from 'react'
import { describe, expect, mock, test } from 'bun:test'
import { activateOnSpace } from './index'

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

  return { click, event, preventDefault }
}

describe(activateOnSpace, () => {
  for (const isSuppressed of [false, true]) {
    test(`PRD-015 prevents Space's scroll, then calls onKeyDown, when ${isSuppressed ? '' : 'not '}suppressed`, () => {
      const calls: string[] = []
      const onKeyDown = mock(() => calls.push('onKeyDown'))
      const { event } = createKeyEvent(' ', calls)

      activateOnSpace({ onKeyDown }, isSuppressed).onKeyDown?.(event)

      expect(calls).toEqual(['preventDefault', 'onKeyDown'])
    })
  }

  test('PRD-015 passes other keys to onKeyDown without preventing them', () => {
    const onKeyDown = mock()
    const { event, preventDefault } = createKeyEvent('Enter')

    activateOnSpace({ onKeyDown }, false).onKeyDown?.(event)

    expect(onKeyDown).toHaveBeenCalledWith(event)
    expect(preventDefault).not.toHaveBeenCalled()
  })

  test('PRD-016 calls onKeyUp, then clicks on Space, when not suppressed', () => {
    const calls: string[] = []
    const { event } = createKeyEvent(' ', calls)
    const onKeyUp = mock(() => calls.push('onKeyUp'))

    activateOnSpace({ onKeyUp }, false).onKeyUp?.(event)

    expect(calls).toEqual(['onKeyUp', 'preventDefault', 'click'])
  })

  test('PRD-016 skips the click when onKeyUp prevents default', () => {
    const { click, event } = createKeyEvent(' ')
    const onKeyUp = mock((keyEvent: KeyboardEvent<never>) =>
      keyEvent.preventDefault(),
    )

    activateOnSpace({ onKeyUp }, false).onKeyUp?.(event)

    expect(click).not.toHaveBeenCalled()
  })

  test('PRD-016 clicks on Space without an onKeyUp, but not on other keys', () => {
    const space = createKeyEvent(' ')
    const enter = createKeyEvent('Enter')
    const { onKeyUp } = activateOnSpace({}, false)

    onKeyUp?.(space.event)
    onKeyUp?.(enter.event)

    expect(space.click).toHaveBeenCalled()
    expect(enter.click).not.toHaveBeenCalled()
  })

  test('PRD-017 keeps onKeyUp as given when suppressed, so Space makes no click', () => {
    const onKeyUp = mock()

    expect(activateOnSpace({ onKeyUp }, true).onKeyUp).toBe(onKeyUp)
    expect(activateOnSpace({}, true).onKeyUp).toBeUndefined()
  })
})
