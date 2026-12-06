import type { ButtonProps } from './Button.types'
import type { ElementType, JSX } from 'react'
import { useButtonProps } from './useButton'

export function Button<TRoot extends ElementType = 'button'>(
  props: ButtonProps<TRoot> & { as?: TRoot },
): JSX.Element
export function Button(props: Parameters<typeof useButtonProps>[0]) {
  const { as: Root = 'button' } = props
  const { buttonProps } = useButtonProps(props)

  return <Root {...buttonProps} />
}
