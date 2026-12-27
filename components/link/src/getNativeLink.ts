import type {
  LinkState,
  NativeLinkRootProps,
  UseLinkResult,
} from './Link.types'
import { getSharedLinkProps } from './getSharedLinkProps'

export function getNativeLink(
  options: NativeLinkRootProps,
  state: LinkState,
): UseLinkResult<'native'> {
  return { linkProps: getSharedLinkProps(options, state) }
}
