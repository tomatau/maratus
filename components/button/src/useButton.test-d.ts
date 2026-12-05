import type { ButtonProps, UseButtonOptions, UseButtonResult } from '.'
import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { expectTypeOf } from 'bun:test'
import { createRef } from 'react'
import { Button, useButton } from '.'

// GPRD-004 useButton returns named prop bags
export const RESULT_KEYS: Record<keyof ReturnType<typeof useButton>, true> = {
  buttonProps: true,
}

// REQ-028 useButton rejects native button attributes on a custom root
export const CUSTOM_ROOT_WITH_TYPE = () =>
  // @ts-expect-error type applies only to a native button
  useButton({ mode: 'custom', type: 'submit' })

// PRD-009 hook roots infer intrinsic modes and require a mode for React components.
export function useButtonRootOptions() {
  const Root = () => null

  expectTypeOf(useButton({})).toEqualTypeOf<UseButtonResult<'native'>>()
  expectTypeOf(useButton({ as: 'button' })).toEqualTypeOf<
    UseButtonResult<'native'>
  >()
  expectTypeOf(useButton({ as: 'div' })).toEqualTypeOf<
    UseButtonResult<'custom'>
  >()
  expectTypeOf(useButton({ mode: 'custom' })).toEqualTypeOf<
    UseButtonResult<'custom'>
  >()
  expectTypeOf(useButton({ as: Root, mode: 'native' })).toEqualTypeOf<
    UseButtonResult<'native', typeof Root>
  >()
  expectTypeOf(useButton({ as: Root, mode: 'custom' })).toEqualTypeOf<
    UseButtonResult<'custom', typeof Root>
  >()
  expectTypeOf<{ as: typeof Root }>().not.toExtend<ButtonProps>()

  // @ts-expect-error React component roots require a mode.
  useButton({ as: Root })
  // @ts-expect-error Intrinsic roots select their own mode.
  useButton({ as: 'button', mode: 'custom' })
}

function Router({ to: _to }: ComponentPropsWithoutRef<'div'> & { to: string }) {
  return null
}

// PRD-009 adapter props survive options forwarded through both public surfaces.
export function useButtonRouter(
  options: UseButtonOptions<'custom', typeof Router>,
) {
  const { buttonProps } = useButton(options)
  expectTypeOf(buttonProps.to).toEqualTypeOf<string>()
  expectTypeOf<{ as: typeof Router; mode: 'custom' }>().not.toExtend<
    UseButtonOptions<'custom', typeof Router>
  >()
  expectTypeOf<{ mode: 'custom' }>().not.toExtend<
    UseButtonOptions<'custom', typeof Router>
  >()
}

// PRD-009 React roots retain their required adapter props.
export function renderRouterButton(props: ButtonProps<typeof Router>) {
  return Button(props)
}

// PRD-009 root selection must distinguish native and custom options.
export function useUnresolvedRoot(
  root: ElementType,
  intrinsic: 'button' | 'div',
) {
  // @ts-expect-error The component mode and intrinsic semantics are unknown.
  useButton({ as: root })
  // @ts-expect-error A union of native and custom roots needs narrowing.
  useButton({ as: intrinsic })
}

// REQ-028 custom roots take global props and exclude native button attributes.
export function useCustomRootProps() {
  useButton({
    as: 'div',
    ref: createRef<HTMLDivElement>(),
    onClick: (event) => {
      expectTypeOf(event.currentTarget).toEqualTypeOf<
        EventTarget & HTMLElement
      >()
    },
  })

  // @ts-expect-error Intrinsic custom roots exclude native button attributes.
  useButton({ as: 'div', type: 'submit' })
  const adapter = {
    as: Router,
    mode: 'custom',
    to: '/settings',
    formAction: '/save',
  } as const
  // @ts-expect-error Custom adapters exclude native button attributes.
  useButton(adapter)
}
