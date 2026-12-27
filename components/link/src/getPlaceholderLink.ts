import type {
  LinkState,
  NativeLinkRootProps,
  UseLinkResult,
} from './Link.types'
import { activateOnEnter } from '@maratus-lib/props'
import { getFirstRole } from './getFirstRole'
import { getSharedLinkProps } from './getSharedLinkProps'
import { omitPlaceholderLinkProps } from './nativeLinkOnlyProps'

const MIDDLE_BUTTON = 1

// An intrinsic anchor with no href. While loading, it stands for a link whose
// destination is not known yet.
export function getPlaceholderLink(
  options: NativeLinkRootProps,
  state: LinkState,
): UseLinkResult<'native'> {
  if (!state.isLoading) {
    return {
      linkProps: getSharedLinkProps(omitPlaceholderLinkProps(options), state),
    }
  }

  const { onAuxClick } = options
  const role = getFirstRole(options.role) ? options.role : 'link'
  const sharedProps = getSharedLinkProps(
    omitPlaceholderLinkProps({ ...options, role }),
    state,
  )

  return {
    linkProps: {
      ...activateOnEnter(sharedProps, { isSuppressed: true }),
      onAuxClick: (event) => {
        if (event.button !== MIDDLE_BUTTON) onAuxClick?.(event)
      },
      'aria-disabled': true,
    },
  }
}
