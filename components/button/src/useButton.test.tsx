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
    expect(viaComponent).toContain('role="button"')
    expect(renderToString(<HookRouterButton />)).toBe(viaComponent)
  })

  test('PRD-009 GPRD-004 returns only the named prop bag and omits as and mode from it', () => {
    function PropBags() {
      const intrinsic = useButton({ as: 'button' })
      const native = useButton({ as: AdapterButton, mode: 'native', to: '/a' })
      const custom = useButton({ as: AdapterButton, mode: 'custom', to: '/a' })

      const keys = [intrinsic, native, custom].map((result) =>
        [
          ...Object.keys(result),
          ...['as', 'mode'].filter((key) => key in result.buttonProps),
        ].join(','),
      )
      return <output>{keys.join(' | ')}</output>
    }

    expect(renderToString(<PropBags />)).toBe(
      '<output>buttonProps | buttonProps | buttonProps</output>',
    )
  })

  test('PRD-013 drops native Button props for a custom intrinsic root', () => {
    function CustomBag() {
      const fromJavaScript: object = NATIVE_ONLY_VALUES
      const { buttonProps } = useButton({ as: 'div', ...fromJavaScript })

      return (
        <output>
          {Object.keys(NATIVE_ONLY_VALUES)
            .filter((key) => key in buttonProps)
            .join()}
        </output>
      )
    }

    expect(renderToString(<CustomBag />)).toBe('<output></output>')
  })

  test('PRD-014 keeps declared React root props that intrinsic roots exclude', () => {
    function AdapterBags() {
      const bags = [
        useButton({ as: DeclaringRoot, mode: 'native', ...NATIVE_ONLY_VALUES })
          .buttonProps,
        useButton({ as: DeclaringRoot, mode: 'custom', ...NATIVE_ONLY_VALUES })
          .buttonProps,
      ]

      return (
        <output>
          {bags
            .map((bag) =>
              Object.entries(NATIVE_ONLY_VALUES)
                .filter(([key, value]) => Reflect.get(bag, key) === value)
                .map(([key]) => key)
                .join(),
            )
            .join(' | ')}
        </output>
      )
    }

    const keys = Object.keys(NATIVE_ONLY_VALUES).join()
    expect(renderToString(<AdapterBags />)).toBe(
      `<output>${keys} | ${keys}</output>`,
    )
  })

  test('PRD-012 defaults to a native button and gives other intrinsic roots custom semantics', () => {
    function IntrinsicRoots() {
      const fallback = useButton({ disabled: true }).buttonProps
      const custom = useButton({ as: 'span', disabled: true }).buttonProps

      return (
        <>
          <button {...fallback} />
          <span {...custom} />
        </>
      )
    }

    const markup = renderToString(<IntrinsicRoots />)
    expect(markup).toMatch(/<button[^>]* disabled=""/)
    expect(markup).not.toMatch(/<button[^>]* role=/)
    expect(markup).toMatch(/<span[^>]* role="button"/)
    expect(markup).not.toMatch(/<span[^>]* disabled=/)
  })

  test('PRD-012 treats a React root without a mode as native at runtime', () => {
    function DefaultModeHookButton() {
      const { buttonProps } = useButton({
        // @ts-expect-error Simulate options arriving from JavaScript.
        as: AdapterButton,
        to: '/settings',
        disabled: true,
      })
      return <button {...buttonProps} />
    }

    function NativeModeHookButton() {
      const { buttonProps } = useButton({
        as: AdapterButton,
        mode: 'native',
        to: '/settings',
        disabled: true,
      })
      return <button {...buttonProps} />
    }

    const viaDefault = renderToString(<DefaultModeHookButton />)

    expect(viaDefault).toBe(renderToString(<NativeModeHookButton />))
    expect(viaDefault).toContain('disabled=""')
  })
})

const NATIVE_ONLY_VALUES = {
  form: 'settings-form',
  formAction: '/save',
  formEncType: 'multipart/form-data',
  formMethod: 'post',
  formNoValidate: true,
  formTarget: '_blank',
  type: 'submit',
} as const

function DeclaringRoot(_props: typeof NATIVE_ONLY_VALUES) {
  return null
}

function AdapterButton({
  to,
  ...props
}: ComponentPropsWithoutRef<'button'> & { to: string }) {
  return (
    <button
      {...props}
      data-to={to}
    />
  )
}

function NativeHookButton() {
  const { buttonProps } = useButton({ children: 'Save' })

  return <button {...buttonProps} />
}

function CustomHookButton() {
  const { buttonProps } = useButton({ as: 'div', children: 'Save' })

  return <div {...buttonProps} />
}
