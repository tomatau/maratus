import type {
  ButtonBaseProps,
  ButtonDisabledBehavior,
  ButtonMode,
  ButtonProps,
  CustomButtonRootProps,
  NativeButtonRootProps,
  UseButtonOptions,
  UseButtonResult,
} from '.'
import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { expectTypeOf } from 'bun:test'
import { createRef } from 'react'
import { useButton } from '.'

// GPRD-004 useButton returns named prop bags
export const RESULT_KEYS: Record<keyof ReturnType<typeof useButton>, true> = {
  buttonProps: true,
}

// PRD-008 the entry point types describe each hook mode and its prop bag.
export function useButtonEntryPointTypes() {
  expectTypeOf<ButtonMode>().toEqualTypeOf<'native' | 'custom'>()
  expectTypeOf<ButtonDisabledBehavior>().toEqualTypeOf<'native' | 'focusable'>()
  expectTypeOf<ButtonBaseProps>().toHaveProperty('type')
  expectTypeOf<ButtonProps<'button'>>().toHaveProperty('type')

  const options: UseButtonOptions = { type: 'submit' }
  expectTypeOf(
    useButton(options).buttonProps,
  ).toEqualTypeOf<NativeButtonRootProps>()
  expectTypeOf(
    useButton({ as: 'div' }).buttonProps,
  ).toEqualTypeOf<CustomButtonRootProps>()
}

// PRD-009 PRD-012 the public option types pass to the hook.
export function useButtonWithPublicOptions(
  anyMode: UseButtonOptions<ButtonMode>,
  intrinsic: ButtonProps,
  custom: UseButtonOptions<'custom'>,
  buttonOrDiv: ButtonProps<'button' | 'div'>,
) {
  expectTypeOf(useButton(anyMode)).toEqualTypeOf<UseButtonResult<ButtonMode>>()
  expectTypeOf(useButton(intrinsic)).toEqualTypeOf<
    UseButtonResult<ButtonMode>
  >()
  expectTypeOf(useButton(custom)).toEqualTypeOf<UseButtonResult<'custom'>>()
  expectTypeOf(useButton(buttonOrDiv)).toExtend<UseButtonResult<ButtonMode>>()
}

// PRD-012 hook roots infer intrinsic modes and require a mode for React components.
export function useButtonRootOptions(
  options: UseButtonOptions<'custom', typeof Router>,
) {
  const Root = () => null

  expectTypeOf(useButton(options).buttonProps.to).toEqualTypeOf<string>()
  // React roots retain their required adapter props.
  expectTypeOf<{ as: typeof Router; mode: 'custom' }>().not.toExtend<
    UseButtonOptions<'custom', typeof Router>
  >()
  expectTypeOf<{ mode: 'custom' }>().not.toExtend<
    UseButtonOptions<'custom', typeof Router>
  >()

  expectTypeOf(useButton({})).toEqualTypeOf<UseButtonResult<'native'>>()
  expectTypeOf(useButton({ as: 'button' })).toEqualTypeOf<
    UseButtonResult<'native'>
  >()
  expectTypeOf(useButton({ as: 'div' })).toEqualTypeOf<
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
  // @ts-expect-error A mode without a React root is invalid.
  useButton({ mode: 'native' })
  // @ts-expect-error A mode without a React root is invalid.
  useButton({ mode: 'custom' })
}

function Router({ to: _to }: ComponentPropsWithoutRef<'div'> & { to: string }) {
  return null
}

// PRD-012 direct hook calls take one kind of root; Button accepts mixed roots.
export function useButtonWithMixedRoots(
  root: ElementType,
  options: ButtonProps<'button' | typeof Router>,
) {
  // @ts-expect-error The component mode and intrinsic semantics are unknown.
  useButton({ as: root })
  // @ts-expect-error Mixed intrinsic and React roots go through Button.
  useButton(options)
}

// PRD-013 custom intrinsic roots take global props and exclude native Button props.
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

  // @ts-expect-error Intrinsic custom roots exclude native Button props.
  useButton({ as: 'div', type: 'submit' })

  type NativeOnlyProp =
    | 'form'
    | 'formAction'
    | 'formEncType'
    | 'formMethod'
    | 'formNoValidate'
    | 'formTarget'
    | 'type'
  expectTypeOf<
    Pick<UseButtonOptions<'custom'>, NativeOnlyProp>
  >().toEqualTypeOf<Partial<Record<NativeOnlyProp, never>>>()
}

// PRD-014 React roots keep declared props that intrinsic roots exclude.
export function useAdapterRootProps() {
  const { buttonProps } = useButton({
    as: FormRouter,
    mode: 'custom',
    formAction: 42,
    type: 'route',
  })
  expectTypeOf(buttonProps.formAction).toEqualTypeOf<number>()
  expectTypeOf(buttonProps.type).toEqualTypeOf<'route'>()

  const wrongFormAction = {
    as: FormRouter,
    mode: 'custom',
    formAction: '/save',
    type: 'route',
  } as const
  // @ts-expect-error React roots keep their declared prop types.
  useButton(wrongFormAction)
}

function FormRouter(_props: { formAction: number; type: 'route' }) {
  return null
}
