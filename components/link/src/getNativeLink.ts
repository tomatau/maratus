import type { LinkState, NativeElementProps, UseLinkResult } from './Link.types'
import { getSharedLinkProps } from './getSharedLinkProps'

export function getNativeLink(
  options: NativeElementProps,
  state: LinkState,
): UseLinkResult<'native'> {
  return { linkProps: getSharedLinkProps(options, state) }
}
