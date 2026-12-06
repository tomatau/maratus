import type { ComponentPropsWithoutRef } from 'react'
import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import * as entryPoint from './index'

const { Button } = entryPoint

describe(Button, () => {
  test('PRD-012 treats a React root without a mode as native at runtime', () => {
    function Root(props: ComponentPropsWithoutRef<'button'>) {
      return <button {...props} />
    }

    const viaDefault = renderToString(
      // @ts-expect-error Simulate props arriving from JavaScript.
      <Button
        as={Root}
        disabled
      />,
    )

    const viaNative = renderToString(
      <Button
        as={Root}
        mode="native"
        disabled
      />,
    )

    expect(viaDefault).toBe(viaNative)
    expect(viaDefault).toContain('disabled=""')
  })

  test('PRD-008 exports the component and hook from the entry point', () => {
    expect(Object.keys(entryPoint).sort()).toEqual(['Button', 'useButton'])
  })
})
