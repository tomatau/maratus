import type {
  NativeLinkState,
  NativeLinkRootProps,
  UseLinkResult,
} from './Link.types'
import { omitProps } from '@maratus-lib/props'
import { getFirstRole } from './getFirstRole'
import { getLoadingLinkProps } from './getLoadingLinkProps'
import { getSharedLinkProps } from './getSharedLinkProps'
import { HYPERLINK_PROPS } from './nativeLinkOnlyProps'

// https://www.w3.org/TR/html-aria/#el-a
const ANCHOR_LINK_ROLES = new Set([
  'button',
  'checkbox',
  'doc-backlink',
  'doc-biblioref',
  'doc-glossref',
  'doc-noteref',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'switch',
  'tab',
  'treeitem',
])

export function getNativeLink(
  options: NativeLinkRootProps,
  state: NativeLinkState,
): UseLinkResult<'native'> {
  const sharedProps = getSharedLinkProps(options, state)
  const { 'aria-disabled': ariaDisabled, href, role, tabIndex } = sharedProps
  const firstRole = getFirstRole(role)

  const linkProps = {
    ...sharedProps,
    'aria-disabled':
      state.isLoading && (!state.isPlaceholder || firstRole)
        ? true
        : ariaDisabled,
  }
  if (!state.isLoading) return { linkProps }

  if (href == null) return { linkProps: getLoadingLinkProps(linkProps) }

  return {
    linkProps: {
      ...getLoadingLinkProps(omitProps(linkProps, HYPERLINK_PROPS)),
      role: firstRole && ANCHOR_LINK_ROLES.has(firstRole) ? role : 'link',
      tabIndex:
        state.disabledState === 'focusableDisabled'
          ? (tabIndex ?? 0)
          : undefined,
    },
  }
}
