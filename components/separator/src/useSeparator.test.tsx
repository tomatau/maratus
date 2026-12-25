import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { Separator } from './Separator'
import { useSeparator } from './useSeparator'

describe(useSeparator, () => {
  test('GPRD-003 defaults to the native root', () => {
    const viaComponent = renderToString(<Separator />)

    const viaHook = renderToString(<NativeHookSeparator />)

    expect(viaHook).toBe(viaComponent)
  })

  test('GPRD-003 adds the separator role in custom mode', () => {
    const viaComponent = renderToString(<Separator as="div" />)

    const viaHook = renderToString(<CustomHookSeparator />)

    expect(viaHook).toBe(viaComponent)
    expect(viaHook).toContain('role="separator"')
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
