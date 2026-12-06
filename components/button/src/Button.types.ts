import type { DisabledBehavior, DisabledState } from '@maratus-lib/props'
import type {
  ComponentPropsWithRef,
  ElementType,
  HTMLAttributes,
  JSX,
  Ref,
  RefCallback,
} from 'react'

export type ButtonDisabledBehavior = DisabledBehavior

type CommandButtonProps = {
  kind?: 'command'
  pressed?: never
}

type ToggleButtonProps = {
  kind: 'toggle'
  pressed: boolean | 'mixed'
}

export type ButtonStateOptions = {
  disabled?: boolean
  disabledBehavior?: ButtonDisabledBehavior
  isLoading?: boolean
} & (CommandButtonProps | ToggleButtonProps)

export type NativeElementProps = Omit<
  ComponentPropsWithRef<'button'>,
  'aria-pressed' | 'role'
>

// A custom root takes global attributes only, so it suits any element.
export type CustomElementProps = Omit<
  HTMLAttributes<HTMLElement>,
  'aria-pressed' | 'role'
> & {
  ref?: Ref<HTMLElement>
}

export type ButtonBaseProps = NativeElementProps & ButtonStateOptions

export type CustomButtonOptions = CustomElementProps & ButtonStateOptions

type ButtonStateHooks = {
  'data-focus-visible'?: ''
  'data-loading'?: ''
}

export type NativeButtonRootProps = ComponentPropsWithRef<'button'> &
  ButtonStateHooks

// A ref callback takes any element, so the props spread on any custom root.
export type CustomButtonRootProps = Omit<
  HTMLAttributes<HTMLElement>,
  'role' | 'tabIndex'
> &
  ButtonStateHooks & {
    ref?: RefCallback<HTMLElement>
    role: 'button'
    tabIndex: number
  }

type ButtonModes = {
  custom: {
    options: CustomButtonOptions
    result: { buttonProps: CustomButtonRootProps }
  }
  native: {
    options: ButtonBaseProps
    result: { buttonProps: NativeButtonRootProps }
  }
}

// `native` renders the native <button>; `custom` adds the
// semantics a non-native root needs.
export type ButtonMode = keyof ButtonModes

type IntrinsicRoot = keyof JSX.IntrinsicElements
export type ButtonComponentRoot = Exclude<ElementType, IntrinsicRoot>

type IntrinsicOptions = {
  native: ButtonBaseProps & { as?: 'button'; mode?: never }
  // A React root may declare these names itself, so only tags exclude them.
  custom: CustomButtonOptions &
    Partial<Record<(typeof NATIVE_BUTTON_ONLY_PROPS)[number], never>> & {
      as: Exclude<IntrinsicRoot, 'button'>
      mode?: never
    }
}

type AdapterProps<TRoot extends ButtonComponentRoot> = Omit<
  ComponentPropsWithRef<TRoot>,
  'as' | 'mode' | keyof ButtonStateOptions
>

type ReactRootProps<
  TRoot extends ButtonComponentRoot,
  TMode extends ButtonMode,
> = TRoot extends ButtonComponentRoot
  ? AdapterProps<TRoot> & { as: TRoot } & {
        [Mode in TMode]: ButtonModes[Mode]['options'] & { mode: Mode }
      }[TMode]
  : never

export type UseButtonOptions<
  TMode extends ButtonMode = 'native',
  TRoot extends ButtonComponentRoot = never,
> = [TRoot] extends [never]
  ? IntrinsicOptions[TMode]
  : ReactRootProps<TRoot, TMode>

export type UseButtonResult<
  TMode extends ButtonMode = 'native',
  TRoot extends ButtonComponentRoot = never,
> = [TRoot] extends [never]
  ? ButtonModes[TMode]['result']
  : {
      buttonProps: ButtonModes[TMode]['result']['buttonProps'] &
        Omit<AdapterProps<TRoot>, keyof ButtonModes[TMode]['options']>
    }

export type IntrinsicButtonMode<TRoot extends IntrinsicRoot> =
  TRoot extends 'button' ? 'native' : 'custom'

// Custom tags share one branch, so a choice between them stays assignable.
type CustomTagProps<TTag extends IntrinsicRoot> = [TTag] extends [never]
  ? never
  : IntrinsicOptions['custom'] & { as: TTag }

export type ButtonProps<TRoot extends ElementType = IntrinsicRoot> =
  | ('button' extends TRoot ? IntrinsicOptions['native'] : never)
  | CustomTagProps<Exclude<Extract<TRoot, IntrinsicRoot>, 'button'>>
  | (TRoot extends ButtonComponentRoot
      ? ReactRootProps<TRoot, ButtonMode>
      : never)

// The disabled option and loading, resolved against disabledBehavior.
export type ButtonDisabledState = DisabledState

export type ButtonState = {
  disabledState: ButtonDisabledState
  isFocusVisible: boolean
  isLoading: boolean
  // Set only for a toggle button.
  pressed: ToggleButtonProps['pressed'] | undefined
}

export type NativeButtonState = ButtonState & { isReactRoot: boolean }

export type ButtonStateProps = Pick<
  HTMLAttributes<HTMLElement>,
  'aria-busy' | 'aria-disabled' | 'aria-pressed' | 'className'
> &
  ButtonStateHooks
import type { NATIVE_BUTTON_ONLY_PROPS } from './nativeButtonOnlyProps'
