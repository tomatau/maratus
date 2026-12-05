import type {
  AreaLinkRootProps,
  IntrinsicLinkMode,
  LinkBaseProps,
  LinkMode,
  LinkProps,
  LinkState,
  ReactLinkRoot,
  UseLinkOptions,
  UseLinkResult,
} from './Link.types'
import type { ElementType, JSX } from 'react'
import { useIsFocusVisible } from '@maratus-lib/focus-modality'
import { getDisabledState, omitProps } from '@maratus-lib/props'
import { getAreaLink } from './getAreaLink'
import { getCustomLink } from './getCustomLink'
import { getNativeLink } from './getNativeLink'
import {
  NATIVE_LINK_ONLY_PROPS,
  omitPlaceholderLinkProps,
} from './nativeLinkOnlyProps'

type LinkInput = {
  as?: ElementType
  mode?: LinkMode
} & Pick<
  LinkBaseProps,
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'disabledBehavior'
  | 'href'
  | 'isLoading'
  | 'role'
> &
  Pick<AreaLinkRootProps, 'alt'>

export function useLink<TMode extends LinkMode, TRoot extends ReactLinkRoot>(
  options: { as: TRoot; mode: TMode } & UseLinkOptions<TMode, NoInfer<TRoot>>,
): UseLinkResult<TMode, TRoot>
export function useLink<TRoot extends keyof JSX.IntrinsicElements>(
  options: { as: TRoot } & LinkProps<NoInfer<TRoot>>,
): UseLinkResult<IntrinsicLinkMode<TRoot>>
export function useLink(
  options: UseLinkOptions<'native'>,
): UseLinkResult<'native'>
export function useLink(
  options: UseLinkOptions<'custom'>,
): UseLinkResult<'custom'>
export function useLink<TMode extends LinkMode>(
  options: UseLinkOptions<TMode>,
): UseLinkResult<TMode>
export function useLink(options: LinkInput): UseLinkResult<LinkMode> {
  return useLinkProps(options)
}

// Link calls this directly: its own overloads already check its props.
export function useLinkProps({
  as = 'a',
  mode: declaredMode,
  disabledBehavior = 'native',
  isLoading = false,
  ...options
}: LinkInput): UseLinkResult<LinkMode> {
  const mode = getLinkMode(as, declaredMode)
  const isIntrinsicRoot = typeof as === 'string'
  const state: LinkState = {
    disabledState: getDisabledState({
      disabled: undefined,
      disabledBehavior,
      isLoading,
    }),
    isFocusVisible: useIsFocusVisible(),
    isLoading,
  }

  switch (mode) {
    case 'area': {
      // React omits an empty href on area elements.
      const { href } = options
      const isPlaceholder = isIntrinsicRoot && (href == null || href === '')
      return getAreaLink(
        isPlaceholder
          ? omitProps(omitPlaceholderLinkProps(options), ['alt'])
          : options,
      )
    }
    case 'custom':
      return getCustomLink(
        isIntrinsicRoot ? omitProps(options, NATIVE_LINK_ONLY_PROPS) : options,
        state,
      )
    case 'native': {
      const isPlaceholder = isIntrinsicRoot && options.href == null
      return getNativeLink(
        isPlaceholder ? omitPlaceholderLinkProps(options) : options,
        { ...state, isPlaceholder },
      )
    }
  }
}

function getLinkMode(root: ElementType, mode: LinkMode = 'native'): LinkMode {
  if (typeof root !== 'string') return mode
  if (root === 'a') return 'native'
  if (root === 'area') return 'area'
  return 'custom'
}
