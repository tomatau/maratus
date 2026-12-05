import { omitProps } from '@maratus-lib/props'
import { getFirstRole } from './getFirstRole'

export const HYPERLINK_PROPS = [
  'href',
  'target',
  'download',
  'ping',
  'rel',
  'hrefLang',
  'type',
  'referrerPolicy',
] as const

export const NATIVE_LINK_ONLY_PROPS = [
  ...HYPERLINK_PROPS,
  'alt',
  'shape',
  'coords',
] as const

export function omitPlaceholderLinkProps<TProps extends { role?: string }>(
  props: TProps,
) {
  return omitProps(
    props,
    getFirstRole(props.role)
      ? HYPERLINK_PROPS
      : ([...HYPERLINK_PROPS, 'aria-label', 'aria-labelledby'] as const),
  )
}
