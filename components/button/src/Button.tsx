import type { ButtonProps, MixedButtonProps } from './Button.types'
import type { ElementType, JSX } from 'react'
import { useButtonProps } from './useButton'

export function Button<TRoot extends ElementType = 'button'>(
  props: ButtonProps<TRoot>,
): JSX.Element
// A union that mixes root kinds, so each member is checked against its own root.
export function Button<TProps extends { as?: ElementType }>(
  props: TProps & NoInfer<MixedButtonProps<TProps>>,
): JSX.Element
// Repeats the first, so a call that fits no overload reports against its root.
export function Button<TRoot extends ElementType = 'button'>(
  props: ButtonProps<TRoot>,
): JSX.Element
export function Button(props: Parameters<typeof useButtonProps>[0]) {
  const { as: Root = 'button' } = props
  const { buttonProps } = useButtonProps(props)

  return <Root {...buttonProps} />
}
