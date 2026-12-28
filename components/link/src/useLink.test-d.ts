import type {
  AreaLinkOptions,
  AreaLinkRootProps,
  CustomLinkOptions,
  CustomLinkRootProps,
  LinkMode,
  LinkProps,
  NativeLinkOptions,
  NativeLinkRootProps,
  ReactRootLinkOptions,
  UseLinkOptions,
  UseLinkResult,
  UseReactRootLinkResult,
} from '.'
import type { ComponentPropsWithRef, RefCallback } from 'react'
import { expectTypeOf } from 'bun:test'
import { useLink } from '.'

// surface: useLink

// GPRD-004 useLink returns only the named linkProps bag.
export const RESULT_KEYS: Record<keyof ReturnType<typeof useLink>, true> = {
  linkProps: true,
}

// PRD-005 PRD-007 the public option types pass to the hook.
export function useLinkWithPublicOptions(
  anyIntrinsic: UseLinkOptions,
  intrinsic: LinkProps,
  custom: CustomLinkOptions,
  nativeOrCustom: NativeLinkOptions | CustomLinkOptions,
  anchorOrSpan: LinkProps<'a' | 'span'>,
) {
  expectTypeOf(useLink(anyIntrinsic)).toEqualTypeOf<UseLinkResult>()
  expectTypeOf(useLink(intrinsic)).toEqualTypeOf<UseLinkResult>()
  expectTypeOf(useLink(custom)).toEqualTypeOf<UseLinkResult<'custom'>>()
  expectTypeOf(useLink(nativeOrCustom)).toEqualTypeOf<UseLinkResult>()
  expectTypeOf(useLink(anchorOrSpan)).toExtend<UseLinkResult>()
}

// PRD-005 PRD-007 GPRD-003 the entry point types describe each hook mode and its prop bag
export function useLinkModes() {
  expectTypeOf<LinkMode>().toEqualTypeOf<'native' | 'custom' | 'area'>()
  expectTypeOf<LinkProps<'a'>>().toHaveProperty('href')

  expectTypeOf<UseLinkOptions>().toEqualTypeOf<
    NativeLinkOptions | CustomLinkOptions | AreaLinkOptions
  >()

  const nativeOptions: NativeLinkOptions = { href: '/settings' }
  const native = useLink(nativeOptions)
  expectTypeOf(native).toEqualTypeOf<UseLinkResult<'native'>>()
  expectTypeOf(native.linkProps).toEqualTypeOf<NativeLinkRootProps>()

  expectTypeOf(useLink({ as: 'a', href: '/settings' })).toEqualTypeOf<
    UseLinkResult<'native'>
  >()
  expectTypeOf(useLink({ as: 'span' })).toEqualTypeOf<UseLinkResult<'custom'>>()
  expectTypeOf(useLink({ as: 'area', alt: 'Settings' })).toEqualTypeOf<
    UseLinkResult<'area'>
  >()

  const custom = useLink({ as: 'span', id: 'settings' })
  expectTypeOf(custom).toEqualTypeOf<UseLinkResult<'custom'>>()
  expectTypeOf(custom.linkProps).toEqualTypeOf<CustomLinkRootProps>()

  const area = useLink({
    as: 'area',
    href: '/settings',
    alt: 'Settings',
    shape: 'rect',
    coords: '0,0,10,10',
    ping: '/log',
  })
  expectTypeOf(area).toEqualTypeOf<UseLinkResult<'area'>>()
  expectTypeOf(area.linkProps).toEqualTypeOf<AreaLinkRootProps>()

  // @ts-expect-error Area mode has no loading option.
  useLink({ as: 'area', isLoading: true })
  // @ts-expect-error A link has no disabled behaviour option.
  useLink({ disabledBehavior: 'native' })
  // @ts-expect-error A mode without a React root is invalid.
  useLink({ mode: 'native' })
  // @ts-expect-error A mode without a React root is invalid.
  useLink({ mode: 'custom' })
  // @ts-expect-error A mode without a React root is invalid.
  useLink({ mode: 'area' })
  // @ts-expect-error Intrinsic roots infer their mode.
  useLink({ as: 'a', mode: 'native' })

  // @ts-expect-error Unknown options are rejected.
  useLink({ href: '/x', bogus: 1 })
  // @ts-expect-error A misspelled href is rejected.
  useLink({ herf: '/x' })
  // @ts-expect-error A misspelled href is rejected alongside valid options.
  useLink({ href: '/settings', herf: '/settings' })
  // @ts-expect-error A misspelled event handler is rejected.
  useLink({ href: '/x', onClik: () => {} })
  // @ts-expect-error A React root's props require a React root.
  useLink({ isLoading: true, to: '/x' })
  // @ts-expect-error Custom mode rejects unknown options.
  useLink({ as: 'span', bogus: 1 })
  // @ts-expect-error Area mode rejects unknown options.
  useLink({ as: 'area', alt: 'a', bogus: 1 })
}

// PRD-005 PRD-035 native React roots declare their mode and keep their own prop types.
export function useReactRootLink(
  options: ReactRootLinkOptions<typeof RouterAnchor, 'native'>,
) {
  const { linkProps } = useLink(options)
  expectTypeOf(linkProps.to).toEqualTypeOf<string>()
  expectTypeOf(useLink(options)).toEqualTypeOf<
    UseReactRootLinkResult<typeof RouterAnchor, 'native'>
  >()

  expectTypeOf<{ href: string }>().not.toExtend<
    ReactRootLinkOptions<typeof RouterAnchor, 'native'>
  >()

  // @ts-expect-error React roots require a mode.
  useLink({ as: RouterAnchor, to: '/settings' })
  // @ts-expect-error React roots keep their required props.
  useLink({ as: RouterAnchor, mode: 'native' })
}

// PRD-005 direct hook calls take one kind of root; Link accepts mixed roots.
export function useLinkWithMixedRoots(
  options: LinkProps<'a' | typeof RouterAnchor>,
) {
  // @ts-expect-error Mixed intrinsic and React roots go through Link.
  useLink(options)
}

function RouterAnchor(_props: { to: string }) {
  return null
}

// PRD-008 custom hook inputs exclude the native attributes.
export function useCustomLinkWithNativeProps() {
  // @ts-expect-error href belongs to a native root.
  useLink({ as: 'div', href: '/settings' })
  // @ts-expect-error coords belongs to an area.
  useLink({ as: 'div', coords: '0,0,10,10' })
  // @ts-expect-error Custom intrinsic roots exclude native attributes.
  useLink({ as: 'span', href: '/settings' })

  type NativeOnlyProps = Pick<
    NativeLinkRootProps,
    | 'href'
    | 'target'
    | 'download'
    | 'ping'
    | 'rel'
    | 'hrefLang'
    | 'type'
    | 'referrerPolicy'
  > &
    Pick<AreaLinkRootProps, 'alt' | 'shape' | 'coords'>
  expectTypeOf<Pick<CustomLinkOptions, keyof NativeOnlyProps>>().toEqualTypeOf<
    Partial<Record<keyof NativeOnlyProps, never>>
  >()
}

// PRD-008 a custom hook result spreads on a custom root with a ref callback.
export function useCustomLinkWithRef() {
  const { linkProps } = useLink({
    as: 'span',
    ref: (node: HTMLElement | null) => {
      node?.focus()
    },
  })

  expectTypeOf(linkProps).toExtend<ComponentPropsWithRef<'div'>>()
  expectTypeOf(linkProps.ref).toEqualTypeOf<
    RefCallback<HTMLElement> | undefined
  >()
}

function VariantRouter(_props: { to: string } | { url: string }) {
  return null
}

// PRD-005 PRD-009 the result keeps a React root's prop variants, so it spreads back on it.
export function useLinkWithRootVariants() {
  const { linkProps } = useLink({ as: VariantRouter, mode: 'native', to: '/' })
  VariantRouter(linkProps)
}

function OtherRouter(_props: { url: string }) {
  return null
}

// PRD-005 the hook takes the options for a choice of React roots.
export function useLinkWithEitherReactRoot(
  options: ReactRootLinkOptions<
    typeof VariantRouter | typeof OtherRouter,
    'native'
  >,
) {
  return useLink(options)
}
