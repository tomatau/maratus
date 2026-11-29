import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { Button } from './Button'
import { useButton } from './useButton'

describe(useButton, () => {
  test('PRD-007 GPRD-003 renders the same native markup as Button', () => {
    const viaComponent = renderToString(<Button>Save</Button>)

    const viaHook = renderToString(<NativeHookButton />)

    expect(viaHook).toBe(viaComponent)
  })

  test('PRD-007 renders the same custom markup as Button', () => {
    const viaComponent = renderToString(<Button as="div">Save</Button>)

    const viaHook = renderToString(<CustomHookButton />)

    expect(viaHook).toBe(viaComponent)
  })
})

function NativeHookButton() {
  const { buttonProps } = useButton({ children: 'Save' })

  return <button {...buttonProps} />
}

function CustomHookButton() {
  const { buttonProps } = useButton({ children: 'Save', mode: 'custom' })

  return <div {...buttonProps} />
}
