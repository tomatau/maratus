import type {
  AreaLinkRootProps,
  LinkBaseProps,
  UseLinkResult,
} from './Link.types'

export function getAreaLink({
  alt,
  children: _children,
  dangerouslySetInnerHTML: _html,
  href,
  ...areaProps
}: AreaLinkRootProps &
  Pick<
    LinkBaseProps,
    'children' | 'dangerouslySetInnerHTML'
  >): UseLinkResult<'area'> {
  return {
    linkProps: {
      ...areaProps,
      ...(href === undefined ? {} : { href }),
      ...(alt === undefined ? {} : { alt }),
    },
  }
}
