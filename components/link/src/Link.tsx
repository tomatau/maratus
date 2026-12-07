import type { LinkInvocationProps, LinkProps } from './Link.types'
import type { ElementType, JSX } from 'react'
import { useLinkProps } from './useLink'

export function Link<TRoot extends ElementType = 'a'>(
  props: LinkProps<TRoot> & { as?: TRoot },
): JSX.Element
// Infer from as so a mixed root value must satisfy each possible root.
export function Link<TRoot extends ElementType>(
  props: { as?: TRoot } & NoInfer<LinkInvocationProps<TRoot>>,
): JSX.Element
export function Link(props: { as?: ElementType }) {
  const { as: Root = 'a' } = props
  const { linkProps } = useLinkProps(props)
  return <Root {...linkProps} />
}
