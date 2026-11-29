import type { KeyboardEvent } from 'react'
import { describe, expect, mock, test } from 'bun:test'
import { activateAsButton } from './index'

const KEY_CASES = [
  { handler: 'onKeyDown', key: 'Enter', name: 'Enter' },
  { handler: 'onKeyUp', key: ' ', name: 'Space' },
] as const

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

describe(activateAsButton, () => {
  for (const { handler, key, name } of KEY_CASES) {
    test(`PRD-026 calls ${handler}, then clicks on ${name}, when not suppressed`, () => {
      const calls: string[] = []
      const { event } = createKeyEvent(key, calls)
      const consumerHandler = mock(() => calls.push(handler))

      activateAsButton({ [handler]: consumerHandler }, { isSuppressed: false })[
        handler
      ]?.(event)

      expect(calls).toEqual([handler, 'preventDefault', 'click'])
    })

    test(`PRD-026 skips the click on ${name} when ${handler} prevents default`, () => {
      const { click, event } = createKeyEvent(key)
      const consumerHandler = mock((keyEvent: KeyboardEvent<never>) =>
        keyEvent.preventDefault(),
      )

      activateAsButton({ [handler]: consumerHandler }, { isSuppressed: false })[
        handler
      ]?.(event)

      expect(click).not.toHaveBeenCalled()
    })

    test(`PRD-027 makes no click on ${name} when suppressed`, () => {
      const { click, event } = createKeyEvent(key)

      activateAsButton({}, { isSuppressed: true })[handler]?.(event)

      expect(click).not.toHaveBeenCalled()
    })
  }

  for (const isSuppressed of [false, true]) {
    test(`PRD-026 PRD-027 prevents Space's scroll on keydown without a click when ${isSuppressed ? '' : 'not '}suppressed`, () => {
      const { click, event, preventDefault } = createKeyEvent(' ')

      activateAsButton({}, { isSuppressed }).onKeyDown?.(event)

      expect(preventDefault).toHaveBeenCalled()
      expect(click).not.toHaveBeenCalled()
    })
  }

  test("PRD-027 drops the consumer's pointer activation when suppressed", () => {
    const props: object = activateAsButton(
      { onClick: mock() },
      { isSuppressed: true },
    )

    expect(props).not.toHaveProperty('onClick')
  })
})
