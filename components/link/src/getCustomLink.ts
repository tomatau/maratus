import type { CustomElementProps, LinkState, UseLinkResult } from './Link.types'
import { activateOnEnter, mergeRefs } from '@maratus-lib/props'
import { getSharedLinkProps } from './getSharedLinkProps'

export function getCustomLink(
  options: CustomElementProps,
  state: LinkState,
): UseLinkResult<'custom'> {
  const { ref, ...sharedProps } = getSharedLinkProps(options, state)

  return {
    linkProps: {
      ...activateOnEnter(sharedProps, { isSuppressed: false }),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      role: 'link',
      tabIndex: sharedProps.tabIndex ?? 0,
    },
  }
}
