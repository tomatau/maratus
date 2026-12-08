import type { LinkProps, LinkPropsRoot } from './Link.types'
import type { ElementType, JSX } from 'react'
import { useLinkProps } from './useLink'

export function Link<TRoot extends ElementType = 'a'>(
  props: LinkProps<TRoot> & { as?: TRoot },
): JSX.Element
// A props union infers its root from every member, not only the first.
export function Link<TProps extends { as?: ElementType }>(
  props: TProps & NoInfer<LinkProps<LinkPropsRoot<TProps>>>,
): JSX.Element
// Last, so a call no overload matches reports on the Link tag.
export function Link<TRoot extends ElementType = 'a'>(
  props: { as?: TRoot } & NoInfer<LinkProps<TRoot>>,
): JSX.Element
// The overloads check the props, so the body only needs the root.
export function Link(props: { as?: ElementType }) {
  const { as: Root = 'a' } = props
  const { linkProps } = useLinkProps(
    props as Parameters<typeof useLinkProps>[0],
  )
  return <Root {...linkProps} />
}
