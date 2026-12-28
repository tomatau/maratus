import type { NATIVE_LINK_ONLY_PROPS } from './nativeLinkOnlyProps'
import type {
  ComponentProps,
  ComponentPropsWithRef,
  ElementType,
  HTMLAttributes,
  JSX,
  Ref,
  RefCallback,
} from 'react'

// `native` renders a native <a>, `area` an image-map <area>, and `custom` adds
// the semantics another element needs.
export type LinkMode = 'native' | 'custom' | 'area'

type IntrinsicRoot = keyof JSX.IntrinsicElements
export type CustomLinkTag = Exclude<IntrinsicRoot, 'a' | 'area'>
export type ReactRoot = Exclude<ElementType, IntrinsicRoot>

export type LinkStateOptions = { isLoading?: boolean }

export type NativeElementProps = ComponentPropsWithRef<'a'>

// Global attributes only, so the props suit any element.
export type CustomElementProps = Omit<HTMLAttributes<HTMLElement>, 'role'> & {
  ref?: Ref<HTMLElement>
}

// React's area type lacks `ping` and `type`, which HTML allows.
export type AreaElementProps = ComponentPropsWithRef<'area'> &
  Pick<NativeElementProps, 'ping' | 'type'>

type AreaContentProp = 'children' | 'dangerouslySetInnerHTML'

// An area is an empty element.
type NoAreaContent = { [Prop in AreaContentProp]?: never }

export type NativeLinkOptions = NativeElementProps &
  LinkStateOptions & { as?: 'a'; mode?: never }

type NativeOnlyProp = (typeof NATIVE_LINK_ONLY_PROPS)[number]

// A custom tag has none of a native link's attributes, such as `href`.
type NoNativeOnlyProps = { [Prop in NativeOnlyProp]?: never }

export type CustomLinkOptions = CustomElementProps &
  LinkStateOptions &
  NoNativeOnlyProps & { as: CustomLinkTag; mode?: never }

type AreaModeOptions = Omit<AreaElementProps, AreaContentProp> &
  NoAreaContent & { isLoading?: never }

export type AreaLinkOptions = AreaModeOptions & { as: 'area'; mode?: never }

type ModeOptions<TMode extends LinkMode> = TMode extends 'native'
  ? NativeElementProps & LinkStateOptions
  : TMode extends 'area'
    ? AreaModeOptions
    : CustomElementProps & LinkStateOptions

// Distributes, so a React root's prop variants stay separate.
type OmitFromEach<TProps, TKey extends PropertyKey> = TProps extends unknown
  ? Omit<TProps, TKey>
  : never

// True only for any: 1 & any is any, but 1 & T is never for other props types.
type IsAny<T> = 0 extends 1 & T ? true : false

// A React root keeps the props it declares, apart from the ones Link reads.
// A root typed only as a component has any props, so Link could check none of
// them and accepts none.
type ReactRootOwnProps<TRoot extends ReactRoot> =
  IsAny<ComponentProps<TRoot>> extends true
    ? never
    : OmitFromEach<
        ComponentPropsWithRef<TRoot>,
        'as' | 'mode' | keyof LinkStateOptions
      >

// Distributes, so each mode keeps its own options.
type ReactRootModeOptions<TMode extends LinkMode> = TMode extends LinkMode
  ? ModeOptions<TMode> & { mode: TMode }
  : never

// Distributes, so each root keeps its own props.
export type ReactRootLinkOptions<
  TRoot extends ReactRoot,
  TMode extends LinkMode = LinkMode,
> = TRoot extends ReactRoot
  ? ReactRootOwnProps<TRoot> & { as: TRoot } & ReactRootModeOptions<TMode>
  : never

// What useLink takes for an intrinsic root.
export type UseLinkOptions =
  | NativeLinkOptions
  | CustomLinkOptions
  | AreaLinkOptions

// The options for each kind of root that TRoot allows. Every custom tag shares
// one set, so a choice such as `as={isItem ? 'li' : 'span'}` still fits.
type RootOptions<TRoot extends ElementType> = TRoot extends 'a'
  ? NativeLinkOptions
  : TRoot extends 'area'
    ? AreaLinkOptions
    : TRoot extends CustomLinkTag
      ? CustomLinkOptions
      : TRoot extends ReactRoot
        ? ReactRootLinkOptions<TRoot>
        : never

export type LinkProps<TRoot extends ElementType = IntrinsicRoot> =
  RootOptions<TRoot> & { as?: TRoot }

// Compares each member with the whole union, so only a union has a member that
// differs.
type IsUnion<T, TWhole = T> = T extends unknown
  ? [TWhole] extends [T]
    ? false
    : true
  : never

// The root each member of a props union renders.
type LinkPropsRoot<TProps> = TProps extends { as: infer TRoot }
  ? Extract<TRoot, ElementType>
  : 'a'

// Props for a union that mixes root kinds, with each member checked against its
// own root. Other props take the overload that checks for unknown props.
export type MixedLinkProps<TProps> =
  true extends IsUnion<TProps> ? LinkProps<LinkPropsRoot<TProps>> : never

type LinkDataAttributes = {
  'data-focus-visible'?: ''
  'data-loading'?: ''
}

export type NativeLinkRootProps = NativeElementProps & LinkDataAttributes

// A ref callback takes any element, so the props spread on any custom root.
export type CustomLinkRootProps = Omit<
  HTMLAttributes<HTMLElement>,
  'role' | 'tabIndex'
> &
  LinkDataAttributes & {
    ref?: RefCallback<HTMLElement>
    role: 'link'
    tabIndex: number
  }

export type AreaLinkRootProps = Omit<AreaElementProps, AreaContentProp>

type ModeRootProps<TMode extends LinkMode> = TMode extends 'native'
  ? NativeLinkRootProps
  : TMode extends 'area'
    ? AreaLinkRootProps
    : CustomLinkRootProps

export type UseLinkResult<TMode extends LinkMode = LinkMode> = {
  linkProps: ModeRootProps<TMode>
}

// A React root also gets back the props it declares that Link does not set.
export type UseReactRootLinkResult<
  TRoot extends ReactRoot,
  TMode extends LinkMode,
> = {
  linkProps: ModeRootProps<TMode> &
    OmitFromEach<ReactRootOwnProps<TRoot>, keyof ModeOptions<TMode>>
}

export type LinkState = {
  isFocusVisible: boolean
  isLoading: boolean
}
