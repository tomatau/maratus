import type { ButtonState, ButtonStateRootProps } from './Button.types'
import type { HTMLAttributes } from 'react'
import clsx from 'clsx'
import styles from './Button.module.css'

type ButtonOptions = Pick<
  HTMLAttributes<HTMLElement>,
  'aria-busy' | 'aria-disabled' | 'className'
>

// Adds the attributes both roots share.
export function getSharedButtonProps<TOptions extends ButtonOptions>(
  options: TOptions,
  { disabledState, isFocusVisible, isLoading, pressed }: ButtonState,
) {
  const {
    'aria-busy': ariaBusy,
    'aria-disabled': ariaDisabled,
    className,
    ...elementProps
  } = options
  const stateProps: ButtonStateRootProps = {
    'aria-busy': ariaBusy ?? (isLoading ? true : undefined),
    'aria-disabled': disabledState === 'enabled' ? ariaDisabled : true,
    'aria-pressed': pressed,
    className: clsx(styles.button, className),
    'data-focus-visible': isFocusVisible ? '' : undefined,
    'data-loading': isLoading ? '' : undefined,
  }

  return { ...elementProps, ...stateProps }
}
