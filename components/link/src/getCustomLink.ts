import type { CustomElementProps, LinkState, UseLinkResult } from './Link.types'
import { activateOnEnter, mergeRefs } from '@maratus-lib/props'
import { getLoadingLinkProps } from './getLoadingLinkProps'
import { getSharedLinkProps } from './getSharedLinkProps'

export function getCustomLink(
  options: CustomElementProps,
  state: LinkState,
): UseLinkResult<'custom'> {
  const { ref, ...sharedProps } = getSharedLinkProps(options, state)

  return {
    linkProps: {
      ...(state.isLoading
        ? getLoadingLinkProps(sharedProps)
        : activateOnEnter(sharedProps, { isSuppressed: false })),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      'aria-disabled': state.isLoading ? true : sharedProps['aria-disabled'],
      role: 'link',
      tabIndex:
        sharedProps.tabIndex ?? (state.disabledState === 'disabled' ? -1 : 0),
    },
  }
}
