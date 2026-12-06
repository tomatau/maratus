import type { KeyboardEvent } from 'react'
import { describe, expect, mock, test } from 'bun:test'
import { suppressActivation } from './index'

function createKeyEvent(key: string) {
  return { key, preventDefault: mock() } as unknown as KeyboardEvent<never>
}

describe(suppressActivation, () => {
  for (const guardKeys of [false, true]) {
    test(`PRD-009 removes every pointer activation handler when suppressed, given guardKeys ${guardKeys}`, () => {
      const itemProps = {
        onClick: mock(),
        onMouseDown: mock(),
        onPointerDown: mock(),
        onTouchStart: mock(),
        title: 'Item',
      }

      const props = suppressActivation(itemProps, true, { guardKeys })

      for (const name of [
        'onClick',
        'onMouseDown',
        'onPointerDown',
        'onTouchStart',
      ]) {
        expect(props).not.toHaveProperty(name)
      }
      expect(props).toHaveProperty('title', 'Item')
    })
  }

  for (const key of ['Enter', ' ']) {
    test(`PRD-010 skips "${key}" in key handlers and prevents its default when suppressed`, () => {
      const onKeyDown = mock()
      const props = suppressActivation({ onKeyDown }, true)
      const event = createKeyEvent(key)

      props.onKeyDown?.(event)

      expect(onKeyDown).not.toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
    })
  }

  for (const { scenario, options } of [
    { scenario: 'omitted options', options: undefined },
    { scenario: 'guardKeys false', options: { guardKeys: false } },
  ]) {
    test(`PRD-010 adds no missing key handler, given ${scenario}`, () => {
      const onKeyDown = mock()
      const onKeyUp = mock()

      expect(suppressActivation({}, true, options)).not.toHaveProperty(
        'onKeyDown',
      )
      expect(suppressActivation({}, true, options)).not.toHaveProperty(
        'onKeyUp',
      )
      expect(
        suppressActivation({ onKeyDown }, true, options),
      ).not.toHaveProperty('onKeyUp')
      expect(suppressActivation({ onKeyUp }, true, options)).not.toHaveProperty(
        'onKeyDown',
      )
    })
  }

  for (const { key, cancels } of [
    { key: 'Enter', cancels: 1 },
    { key: ' ', cancels: 1 },
    { key: 'Tab', cancels: 0 },
  ]) {
    test(`PRD-010 adds both missing key handlers with guardKeys and cancels "${key}" ${cancels} times in each`, () => {
      const props = suppressActivation({ onKeyDown: undefined }, true, {
        guardKeys: true,
      })
      const keyDown = createKeyEvent(key)
      const keyUp = createKeyEvent(key)

      props.onKeyDown(keyDown)
      props.onKeyUp(keyUp)

      expect(keyDown.preventDefault).toHaveBeenCalledTimes(cancels)
      expect(keyUp.preventDefault).toHaveBeenCalledTimes(cancels)
    })
  }

  for (const { scenario, supplied, missing } of [
    { scenario: 'onKeyDown', supplied: 'onKeyDown', missing: 'onKeyUp' },
    { scenario: 'onKeyUp', supplied: 'onKeyUp', missing: 'onKeyDown' },
  ] as const) {
    test(`PRD-010 guards both key handlers with guardKeys, given only ${scenario}`, () => {
      const handler = mock()
      const props = suppressActivation({ [supplied]: handler }, true, {
        guardKeys: true,
      })
      const arrow = createKeyEvent('ArrowDown')

      props[supplied](arrow)

      expect(handler).toHaveBeenCalledWith(arrow)
      for (const key of ['Enter', ' ']) {
        const missingEvent = createKeyEvent(key)
        const suppliedEvent = createKeyEvent(key)

        props[missing](missingEvent)
        props[supplied](suppliedEvent)

        expect(missingEvent.preventDefault).toHaveBeenCalledTimes(1)
        expect(suppliedEvent.preventDefault).toHaveBeenCalledTimes(1)
      }
      expect(handler).toHaveBeenCalledTimes(1)
    })
  }

  for (const { key, cancels } of [
    { key: 'Enter', cancels: 1 },
    { key: ' ', cancels: 1 },
    { key: 'Tab', cancels: 0 },
  ]) {
    test(`PRD-010 wraps a supplied onKeyUp without guardKeys and cancels "${key}" ${cancels} times`, () => {
      const onKeyUp = mock()
      const props = suppressActivation({ onKeyUp }, true)
      const event = createKeyEvent(key)

      props.onKeyUp?.(event)

      expect(event.preventDefault).toHaveBeenCalledTimes(cancels)
      if (cancels) {
        expect(onKeyUp).not.toHaveBeenCalled()
      } else {
        expect(onKeyUp).toHaveBeenCalledWith(event)
      }
    })
  }

  test('PRD-010 passes other keys to key handlers when suppressed', () => {
    const onKeyDown = mock()
    const props = suppressActivation({ onKeyDown }, true)
    const event = createKeyEvent('ArrowDown')

    props.onKeyDown?.(event)

    expect(onKeyDown).toHaveBeenCalledWith(event)
  })

  test('PRD-011 returns the props unchanged when not suppressed', () => {
    const props = { onClick: mock() }

    expect(suppressActivation(props, false)).toBe(props)
    expect(suppressActivation(props, false, { guardKeys: true })).toBe(props)
  })
})
