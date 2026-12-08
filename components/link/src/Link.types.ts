import type { NATIVE_LINK_ONLY_PROPS } from './nativeLinkOnlyProps'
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

export type LinkDisabledBehavior = DisabledBehavior

type LinkLoadingOptions = {
  disabledBehavior?: LinkDisabledBehavior
  isLoading?: boolean
}

export type LinkBaseProps = ComponentPropsWithRef<'a'> & LinkLoadingOptions

type LinkStateHooks = {
  'data-focus-visible'?: ''
  'data-loading'?: ''
}

export type NativeLinkRootProps = ComponentPropsWithRef<'a'> & LinkStateHooks

export type CustomLinkRootProps = Omit<
  HTMLAttributes<HTMLElement>,
  'role' | 'tabIndex'
> &
  LinkStateHooks & {
    ref?: RefCallback<HTMLElement>
    role: 'link'
    tabIndex: number
  }

export type AreaLinkRootProps = Omit<
  ComponentPropsWithRef<'area'>,
  'children' | 'dangerouslySetInnerHTML'
> &
  Pick<LinkBaseProps, 'ping' | 'type'>

export type CustomElementProps = Omit<HTMLAttributes<HTMLElement>, 'role'> & {
  ref?: Ref<HTMLElement>
}

type NativeLinkOnlyProp = (typeof NATIVE_LINK_ONLY_PROPS)[number]

type AreaOptions = AreaLinkRootProps & {
  children?: never
  dangerouslySetInnerHTML?: never
  disabledBehavior?: never
  isLoading?: never
}

type CustomOptions = CustomElementProps &
  LinkLoadingOptions &
  Partial<Record<NativeLinkOnlyProp, never>>

type ResultByMode = {
  area: { linkProps: AreaLinkRootProps }
  custom: { linkProps: CustomLinkRootProps }
  native: { linkProps: NativeLinkRootProps }
}

export type LinkMode = keyof ResultByMode

type IntrinsicRoot = keyof JSX.IntrinsicElements
export type ReactLinkRoot = Exclude<ElementType, IntrinsicRoot>

type RootByMode = {
  native: 'a'
  area: 'area'
  custom: Exclude<IntrinsicRoot, 'a' | 'area'>
}

// Intrinsic roots imply their mode, so they take no mode prop.
type IntrinsicOptionsByMode = {
  native: LinkBaseProps & { as?: 'a'; mode?: never }
  area: AreaOptions & { as: 'area'; mode?: never }
  custom: CustomOptions & { as: RootByMode['custom']; mode?: never }
}

// A mapped type, not a plain lookup, so useLink can infer TMode from options.
type IntrinsicOptions<TMode extends LinkMode> = {
  [Mode in TMode]: IntrinsicOptionsByMode[Mode]
}[TMode]

type LinkOwnProp = 'as' | 'mode' | 'isLoading' | 'disabledBehavior'

// Omit from each props variant separately so their differences survive.
type OmitFromEachVariant<
  TProps,
  TKey extends PropertyKey,
> = TProps extends unknown ? Omit<TProps, TKey> : never

// True only for any: 1 & any is any, but 1 & T is never for other props types.
type IsAny<T> = 0 extends 1 & T ? true : false

// A root typed only as a component has any props, so it accepts none.
type AdapterProps<TRoot extends ReactLinkRoot> =
  IsAny<ComponentProps<TRoot>> extends true
    ? never
    : OmitFromEachVariant<ComponentPropsWithRef<TRoot>, LinkOwnProp>

type AdapterOptions = {
  native: LinkBaseProps
  custom: CustomElementProps & LinkLoadingOptions
  area: AreaOptions
}

// React roots declare their mode.
type AdapterOptionsByMode = {
  native: AdapterOptions['native'] & { mode: 'native' }
  custom: AdapterOptions['custom'] & { mode: 'custom' }
  area: AdapterOptions['area'] & { mode: 'area' }
}

type ReactRootProps<
  TRoot extends ReactLinkRoot,
  TMode extends LinkMode,
> = TRoot extends ReactLinkRoot
  ? AdapterProps<TRoot> & { as: TRoot } & AdapterOptionsByMode[TMode]
  : never

export type UseLinkOptions<
  TMode extends LinkMode = 'native',
  TRoot extends ReactLinkRoot = never,
> = [TRoot] extends [never]
  ? IntrinsicOptions<TMode>
  : ReactRootProps<TRoot, TMode>

export type UseLinkResult<
  TMode extends LinkMode = 'native',
  TRoot extends ReactLinkRoot = never,
> = [TRoot] extends [never]
  ? ResultByMode[TMode]
  : {
      linkProps: ResultByMode[TMode]['linkProps'] &
        Omit<AdapterProps<TRoot>, keyof AdapterOptions[TMode]>
    }

export type IntrinsicLinkMode<TRoot extends IntrinsicRoot> = TRoot extends 'a'
  ? 'native'
  : TRoot extends 'area'
    ? 'area'
    : 'custom'

export type LinkProps<TRoot extends ElementType = IntrinsicRoot> =
  TRoot extends IntrinsicRoot
    ? IntrinsicOptionsByMode[IntrinsicLinkMode<TRoot>] & { as?: TRoot }
    : TRoot extends ReactLinkRoot
      ? ReactRootProps<TRoot, LinkMode>
      : never

// The root each member of a props union renders.
export type LinkPropsRoot<TProps> = TProps extends { as: infer TRoot }
  ? TRoot extends ElementType
    ? TRoot
    : never
  : 'a'

export type LinkState = {
  disabledState: DisabledState
  isFocusVisible: boolean
  isLoading: boolean
}

// A placeholder is an intrinsic anchor with no href.
export type NativeLinkState = LinkState & { isPlaceholder: boolean }
