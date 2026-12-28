import type { LinkProps, MixedLinkProps } from './Link.types'
import type { ElementType, JSX } from 'react'
import { useLinkProps } from './useLink'

export function Link<TRoot extends ElementType = 'a'>(
  props: LinkProps<TRoot>,
): JSX.Element
// A union that mixes root kinds, so each member is checked against its own root.
export function Link<TProps extends { as?: ElementType }>(
  props: TProps & NoInfer<MixedLinkProps<TProps>>,
): JSX.Element
// Repeats the first, so a call that fits no overload reports against its root.
export function Link<TRoot extends ElementType = 'a'>(
  props: LinkProps<TRoot>,
): JSX.Element
export function Link(props: Parameters<typeof useLinkProps>[0]) {
  const { as: Root = 'a' } = props
  const { linkProps } = useLinkProps(props)

  return <Root {...linkProps} />
}
