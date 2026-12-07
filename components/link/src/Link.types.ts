import type { NATIVE_LINK_ONLY_PROPS } from './nativeLinkOnlyProps'
import type { DisabledBehavior, DisabledState } from '@maratus-lib/props'
import type {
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

type LinkModes = {
  area: {
    options: AreaOptions
    result: { linkProps: AreaLinkRootProps }
  }
  custom: {
    options: CustomOptions
    result: { linkProps: CustomLinkRootProps }
  }
  native: {
    options: LinkBaseProps
    result: { linkProps: NativeLinkRootProps }
  }
}

export type LinkMode = keyof LinkModes

type IntrinsicRoot = keyof JSX.IntrinsicElements
export type ReactLinkRoot = Exclude<ElementType, IntrinsicRoot>

type RootByMode = {
  native: 'a'
  area: 'area'
  custom: Exclude<IntrinsicRoot, 'a' | 'area'>
}

type IntrinsicOptions<TMode extends LinkMode> = {
  [Mode in TMode]: LinkModes[Mode]['options'] & {
    mode?: never
  } & (Mode extends 'native'
      ? { as?: RootByMode[Mode] }
      : { as: RootByMode[Mode] })
}[TMode]

type AdapterProps<TRoot extends ReactLinkRoot> = Omit<
  ComponentPropsWithRef<TRoot>,
  'as' | 'mode' | 'isLoading' | 'disabledBehavior'
>

type AdapterOptions = {
  native: LinkBaseProps
  custom: CustomElementProps & LinkLoadingOptions
  area: AreaOptions
}

type ReactRootProps<
  TRoot extends ReactLinkRoot,
  TMode extends LinkMode,
> = TRoot extends ReactLinkRoot
  ? AdapterProps<TRoot> & { as: TRoot } & {
        [Mode in TMode]: AdapterOptions[Mode] & { mode: Mode }
      }[TMode]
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
  ? LinkModes[TMode]['result']
  : {
      linkProps: LinkModes[TMode]['result']['linkProps'] &
        Omit<AdapterProps<TRoot>, keyof AdapterOptions[TMode]>
    }

export type IntrinsicLinkMode<TRoot extends IntrinsicRoot> = TRoot extends 'a'
  ? 'native'
  : TRoot extends 'area'
    ? 'area'
    : 'custom'

// A union-valued root must satisfy every React root it could select.
// Inferring one parameter from a union of functions intersects their props.
type ReactRootPropsIntersection<TRoot extends ElementType> = (
  Extract<TRoot, ReactLinkRoot> extends infer TRoots
    ? TRoots extends ReactLinkRoot
      ? (props: AdapterProps<TRoots>) => void
      : never
    : never
) extends (props: infer TProps) => void
  ? TProps
  : never

// Preserve the restrictions of every intrinsic root in a mixed union.
type MixedIntrinsicRestrictions<TRoot extends ElementType> = ([
  Extract<TRoot, RootByMode['custom']>,
] extends [never]
  ? unknown
  : Partial<Record<NativeLinkOnlyProp, never>>) &
  ([Extract<TRoot, 'area'>] extends [never]
    ? unknown
    : Pick<
        AreaOptions,
        | 'children'
        | 'dangerouslySetInnerHTML'
        | 'disabledBehavior'
        | 'isLoading'
      >)

// The general React root type erases the adapter's required props.
// The [] checks ask about the whole union, not each member.
type MixedRootProps<TRoot extends ElementType> = ReactLinkRoot extends TRoot
  ? never
  : [Extract<TRoot, IntrinsicRoot>] extends [never]
    ? never
    : [Extract<TRoot, ReactLinkRoot>] extends [never]
      ? never
      : ReactRootPropsIntersection<TRoot> &
          MixedIntrinsicRestrictions<TRoot> &
          (
            | (AdapterOptions['native'] & { mode: 'native' })
            | (AdapterOptions['custom'] & { mode: 'custom' })
            | (AdapterOptions['area'] & { mode: 'area' })
          ) & { as: TRoot }

// Generic wrappers forward the props for each root as a distributive union.
export type LinkProps<TRoot extends ElementType = IntrinsicRoot> =
  TRoot extends IntrinsicRoot
    ? IntrinsicOptions<IntrinsicLinkMode<TRoot>> & { as?: TRoot }
    : TRoot extends ReactLinkRoot
      ? ReactRootProps<TRoot, LinkMode>
      : never

// An uncorrelated root value needs the mixed case as well.
export type LinkInvocationProps<TRoot extends ElementType> =
  | LinkProps<TRoot>
  | MixedRootProps<TRoot>

export type LinkState = {
  disabledState: DisabledState
  isFocusVisible: boolean
  isLoading: boolean
}

// A placeholder is an intrinsic anchor with no href.
export type NativeLinkState = LinkState & { isPlaceholder: boolean }
