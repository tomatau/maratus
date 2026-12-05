import type { ComponentPropsWithoutRef } from 'react'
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

  test('PRD-007 renders the same React adapter markup as Button', () => {
    function Router({
      to,
      ...props
    }: ComponentPropsWithoutRef<'div'> & { to: string }) {
      return (
        <div
          {...props}
          data-to={to}
        />
      )
    }

    function HookRouterButton() {
      const { buttonProps } = useButton({
        as: Router,
        mode: 'custom',
        to: '/settings',
      })
      return <Router {...buttonProps} />
    }

    const viaComponent = renderToString(
      <Button
        as={Router}
        mode="custom"
        to="/settings"
      />,
    )
    expect(viaComponent).toContain('data-to="/settings"')
    expect(renderToString(<HookRouterButton />)).toBe(viaComponent)
  })

  test('PRD-009 requires a mode for React roots at runtime', () => {
    const Root = () => <button />
    expect(() =>
      // @ts-expect-error Simulate props arriving from JavaScript.
      renderToString(<Button as={Root} />),
    ).toThrow('Button requires a mode when as is a React component.')
  })
})

function NativeHookButton() {
  const { buttonProps } = useButton({ children: 'Save' })

  return <button {...buttonProps} />
}

function CustomHookButton() {
  const { buttonProps } = useButton({ as: 'div', children: 'Save' })

  return <div {...buttonProps} />
}
