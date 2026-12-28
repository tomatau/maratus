import type { NATIVE_BUTTON_ONLY_PROPS } from './nativeButtonOnlyProps'
import type { DisabledBehavior, DisabledState } from '@maratus-lib/props'
import type {
  ComponentProps,
  ComponentPropsWithRef,
  ElementType,
  HTMLAttributes,
  JSX,
  Ref,
  RefCallback,
} from 'react'

export type ButtonDisabledBehavior = DisabledBehavior

// `native` renders a native <button>; `custom` adds the semantics another
// element needs.
export type ButtonMode = 'native' | 'custom'

type IntrinsicRoot = keyof JSX.IntrinsicElements
export type CustomButtonTag = Exclude<IntrinsicRoot, 'button'>
export type ReactRoot = Exclude<ElementType, IntrinsicRoot>

type CommandButtonOptions = { kind?: 'command'; pressed?: never }
type ToggleButtonOptions = { kind: 'toggle'; pressed: boolean | 'mixed' }

// The options every root takes.
export type ButtonStateOptions = {
  disabled?: boolean
  disabledBehavior?: ButtonDisabledBehavior
  isLoading?: boolean
} & (CommandButtonOptions | ToggleButtonOptions)

// Button sets these itself.
type OwnedProp = 'aria-pressed' | 'role'

export type NativeElementProps = Omit<
  ComponentPropsWithRef<'button'>,
  OwnedProp
>

// Global attributes only, so the props suit any element.
export type CustomElementProps = Omit<
  HTMLAttributes<HTMLElement>,
  OwnedProp
> & {
  ref?: Ref<HTMLElement>
}

type ModeElementProps<TMode extends ButtonMode> = TMode extends 'native'
  ? NativeElementProps
  : CustomElementProps

export type NativeButtonOptions = NativeElementProps &
  ButtonStateOptions & { as?: 'button'; mode?: never }

type NativeOnlyProp = (typeof NATIVE_BUTTON_ONLY_PROPS)[number]

// A custom tag has none of a native button's form attributes, such as `type`.
type NoNativeOnlyProps = { [Prop in NativeOnlyProp]?: never }

export type CustomButtonOptions = CustomElementProps &
  ButtonStateOptions &
  NoNativeOnlyProps & { as: CustomButtonTag; mode?: never }

// Distributes, so a React root's prop variants stay separate.
type OmitFromEach<TProps, TKey extends PropertyKey> = TProps extends unknown
  ? Omit<TProps, TKey>
  : never

// True only for any: 1 & any is any, but 1 & T is never for other props types.
type IsAny<T> = 0 extends 1 & T ? true : false

// A React root keeps the props it declares, apart from the ones Button reads.
// A root typed only as a component has any props, so Button could check none of
// them and accepts none.
type ReactRootOwnProps<TRoot extends ReactRoot> =
  IsAny<ComponentProps<TRoot>> extends true
    ? never
    : OmitFromEach<
        ComponentPropsWithRef<TRoot>,
        'as' | 'mode' | keyof ButtonStateOptions
      >

// Distributes, so each mode keeps its own element props.
type ReactRootModeOptions<TMode extends ButtonMode> = TMode extends ButtonMode
  ? ModeElementProps<TMode> & { mode: TMode }
  : never

// Distributes, so each root keeps its own props.
export type ReactRootButtonOptions<
  TRoot extends ReactRoot,
  TMode extends ButtonMode = ButtonMode,
> = TRoot extends ReactRoot
  ? ReactRootOwnProps<TRoot> &
      ButtonStateOptions & { as: TRoot } & ReactRootModeOptions<TMode>
  : never

// What useButton takes for an intrinsic root.
export type UseButtonOptions = NativeButtonOptions | CustomButtonOptions

// The options for each kind of root that TRoot allows. Every custom tag shares
// one set, so a choice such as `as={isItem ? 'li' : 'span'}` still fits.
type RootOptions<TRoot extends ElementType> = TRoot extends 'button'
  ? NativeButtonOptions
  : TRoot extends CustomButtonTag
    ? CustomButtonOptions
    : TRoot extends ReactRoot
      ? ReactRootButtonOptions<TRoot>
      : never

export type ButtonProps<TRoot extends ElementType = IntrinsicRoot> =
  RootOptions<TRoot> & { as?: TRoot }

// Compares each member with the whole union, so only a union has a member that
// differs.
type IsUnion<T, TWhole = T> = T extends unknown
  ? [TWhole] extends [T]
    ? false
    : true
  : never

// The root each member of a props union renders.
type ButtonPropsRoot<TProps> = TProps extends { as: infer TRoot }
  ? Extract<TRoot, ElementType>
  : 'button'

// Props for a union that mixes root kinds, with each member checked against its
// own root. Other props take the overload that checks for unknown props.
export type MixedButtonProps<TProps> =
  true extends IsUnion<TProps> ? ButtonProps<ButtonPropsRoot<TProps>> : never

type ButtonDataAttributes = {
  'data-focus-visible'?: ''
  'data-loading'?: ''
}

export type NativeButtonRootProps = ComponentPropsWithRef<'button'> &
  ButtonDataAttributes

// A ref callback takes any element, so the props spread on any custom root.
export type CustomButtonRootProps = Omit<
  HTMLAttributes<HTMLElement>,
  'role' | 'tabIndex'
> &
  ButtonDataAttributes & {
    ref?: RefCallback<HTMLElement>
    role: 'button'
    tabIndex: number
  }

type ModeRootProps<TMode extends ButtonMode> = TMode extends 'native'
  ? NativeButtonRootProps
  : CustomButtonRootProps

export type UseButtonResult<TMode extends ButtonMode = ButtonMode> = {
  buttonProps: ModeRootProps<TMode>
}

// A React root also gets back the props it declares that Button does not set.
export type UseReactRootButtonResult<
  TRoot extends ReactRoot,
  TMode extends ButtonMode,
> = {
  buttonProps: ModeRootProps<TMode> &
    OmitFromEach<ReactRootOwnProps<TRoot>, keyof ModeElementProps<TMode>>
}

export type ButtonState = {
  disabledState: DisabledState
  isFocusVisible: boolean
  isLoading: boolean
  // Set only for a toggle button.
  pressed: ToggleButtonOptions['pressed'] | undefined
}

export type NativeButtonState = ButtonState & { isReactRoot: boolean }

export type ButtonStateRootProps = Pick<
  HTMLAttributes<HTMLElement>,
  'aria-busy' | 'aria-disabled' | 'aria-pressed' | 'className'
> &
  ButtonDataAttributes
