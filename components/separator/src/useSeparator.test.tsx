import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { Separator } from './Separator'
import { useSeparator } from './useSeparator'

describe(useSeparator, () => {
  test('PRD-002 GPRD-003 renders the same native markup as Separator', () => {
    const viaComponent = renderToString(<Separator />)

    const viaHook = renderToString(<NativeHookSeparator />)

    expect(viaHook).toBe(viaComponent)
  })

  test('PRD-002 renders the same custom markup as Separator', () => {
    const viaComponent = renderToString(<Separator as="div" />)

    const viaHook = renderToString(<CustomHookSeparator />)

    expect(viaHook).toBe(viaComponent)
  })
})

function NativeHookSeparator() {
  const { separatorProps } = useSeparator({})

  return <hr {...separatorProps} />
}

function CustomHookSeparator() {
  const { separatorProps } = useSeparator({ mode: 'custom' })

  return <div {...separatorProps} />
}
