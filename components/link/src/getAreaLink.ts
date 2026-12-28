import type { AreaElementProps, UseLinkResult } from './Link.types'

export function getAreaLink({
  alt,
  children: _children,
  dangerouslySetInnerHTML: _html,
  href,
  ...areaProps
}: AreaElementProps): UseLinkResult<'area'> {
  return {
    linkProps: {
      ...areaProps,
      ...(href === undefined ? {} : { href }),
      ...(alt === undefined ? {} : { alt }),
    },
  }
}
