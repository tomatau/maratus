import type {
  ButtonComponentRoot,
  ButtonMode,
  ButtonProps,
  UseButtonResult,
} from './Button.types'
import type { JSX } from 'react'
import { useButton } from './useButton'

export function Button<TRoot extends ButtonComponentRoot>(
  props: { as: TRoot } & ButtonProps<NoInfer<TRoot>>,
): JSX.Element
export function Button(props: ButtonProps): JSX.Element
export function Button(props: ButtonProps | ButtonProps<ButtonComponentRoot>) {
  const { as: Root = 'button' } = props
  // Both branches of Button's prop union are accepted by useButton's overloads.
  const { buttonProps } = (
    useButton as (options: typeof props) => UseButtonResult<ButtonMode>
  )(props)

  return <Root {...buttonProps} />
}
