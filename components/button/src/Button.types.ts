import type { DisabledBehavior, DisabledState } from '@maratus-lib/props'
import type {
  ComponentPropsWithRef,
  ElementType,
  HTMLAttributes,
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

type NativeElementProps = Omit<
  ComponentPropsWithRef<'button'>,
  'aria-pressed' | 'role'
>

// A custom root takes global attributes only, so it suits any element.
type CustomElementProps = Omit<
  HTMLAttributes<HTMLElement>,
  'aria-pressed' | 'role'
> & {
  ref?: Ref<HTMLElement>
}

export type ButtonBaseProps = NativeElementProps & ButtonStateOptions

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
    options: CustomElementProps & ButtonStateOptions & { mode: 'custom' }
    result: { buttonProps: CustomButtonRootProps }
  }
  native: {
    options: ButtonBaseProps & { mode?: 'native' }
    result: { buttonProps: NativeButtonRootProps }
  }
}

// `native` renders the native <button>; `custom` adds the
// semantics a non-native root needs.
export type ButtonMode = keyof ButtonModes

export type UseButtonOptions<TMode extends ButtonMode = 'native'> =
  ButtonModes[TMode]['options'] & { mode?: TMode }

export type UseButtonResult<TMode extends ButtonMode = 'native'> =
  ButtonModes[TMode]['result']

export type ButtonProps = ButtonBaseProps & {
  as?: ElementType
}

// The disabled option and loading, resolved against disabledBehavior.
export type ButtonDisabledState = DisabledState

export type ButtonState = {
  disabledState: ButtonDisabledState
  isFocusVisible: boolean
  isLoading: boolean
}

export type ButtonStateProps = Pick<
  HTMLAttributes<HTMLElement>,
  'aria-busy' | 'aria-disabled' | 'aria-pressed' | 'className'
> &
  ButtonStateHooks
