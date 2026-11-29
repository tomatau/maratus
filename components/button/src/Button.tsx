import type { ButtonProps } from './Button.types'
import { useButton } from './useButton'

export function Button(props: ButtonProps) {
  const { as: Root = 'button', ...options } = props
  const { buttonProps } = useButton({
    ...options,
    mode: Root === 'button' ? 'native' : 'custom',
  })

  return <Root {...buttonProps} />
}
