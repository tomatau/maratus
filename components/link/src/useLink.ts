import type {
  AreaElementProps,
  AreaLinkOptions,
  CustomLinkOptions,
  LinkMode,
  LinkState,
  LinkStateOptions,
  NativeLinkOptions,
  ReactRoot,
  ReactRootLinkOptions,
  UseLinkOptions,
  UseLinkResult,
  UseReactRootLinkResult,
} from './Link.types'
import type { ElementType } from 'react'
import { useIsFocusVisible } from '@maratus-lib/focus-modality'
import { omitProps } from '@maratus-lib/props'
import { getAreaLink } from './getAreaLink'
import { getCustomLink } from './getCustomLink'
import { getNativeLink } from './getNativeLink'
import { getPlaceholderLink } from './getPlaceholderLink'
import {
  NATIVE_LINK_ONLY_PROPS,
  omitPlaceholderLinkProps,
} from './nativeLinkOnlyProps'

type LinkInput = {
  as?: ElementType
  mode?: LinkMode
} & LinkStateOptions &
  Pick<
    AreaElementProps,
    'alt' | 'children' | 'dangerouslySetInnerHTML' | 'href' | 'role'
  >

export function useLink<TRoot extends ReactRoot, TMode extends LinkMode>(
  options: ReactRootLinkOptions<TRoot, TMode>,
): UseReactRootLinkResult<TRoot, TMode>
export function useLink(options: NativeLinkOptions): UseLinkResult<'native'>
export function useLink(options: AreaLinkOptions): UseLinkResult<'area'>
export function useLink(options: CustomLinkOptions): UseLinkResult<'custom'>
// A choice between intrinsic roots fits no overload above.
export function useLink(options: UseLinkOptions): UseLinkResult
export function useLink(options: LinkInput): UseLinkResult {
  return useLinkProps(options)
}

// Link calls this directly: its own overloads already check its props.
export function useLinkProps({
  as = 'a',
  mode: declaredMode,
  isLoading = false,
  ...options
}: LinkInput): UseLinkResult {
  const mode = getLinkMode(as, declaredMode)
  const isIntrinsicRoot = typeof as === 'string'
  const state: LinkState = {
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
    case 'native':
      return isIntrinsicRoot && options.href == null
        ? getPlaceholderLink(options, state)
        : getNativeLink(options, state)
  }
}

function getLinkMode(root: ElementType, mode: LinkMode = 'native'): LinkMode {
  if (typeof root !== 'string') return mode
  if (root === 'a') return 'native'
  if (root === 'area') return 'area'
  return 'custom'
}
