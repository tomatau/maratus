import type { LinkProps } from './Link.types'
import type { ElementType, JSX } from 'react'
import { useLinkProps } from './useLink'

export function Link<TRoot extends ElementType = 'a'>(
  props: LinkProps<TRoot> & { as?: TRoot },
): JSX.Element
export function Link(props: Parameters<typeof useLinkProps>[0]) {
  const { as: Root = 'a' } = props
  const { linkProps } = useLinkProps(props)
  return <Root {...linkProps} />
}
