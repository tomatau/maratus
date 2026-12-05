import type {
  ButtonMode,
  ButtonState,
  ButtonStateOptions,
  ButtonStateProps,
} from './Button.types'
import type { ElementType, HTMLAttributes } from 'react'
import clsx from 'clsx'
import styles from './Button.module.css'

type ButtonOptions = ButtonStateOptions &
  Pick<
    HTMLAttributes<HTMLElement>,
    'aria-busy' | 'aria-disabled' | 'className'
  > & { as?: ElementType; mode?: ButtonMode }

// Swaps the button's state options for the attributes both roots share.
export function getSharedButtonProps<TOptions extends ButtonOptions>(
  options: TOptions,
  { disabledState, isFocusVisible, isLoading }: ButtonState,
) {
  const {
    'aria-busy': ariaBusy,
    'aria-disabled': ariaDisabled,
    as: _as,
    className,
    disabled: _disabled,
    disabledBehavior: _disabledBehavior,
    isLoading: _isLoading,
    kind,
    mode: _mode,
    pressed,
    ...elementProps
  } = options
  const stateProps: ButtonStateProps = {
    'aria-busy': ariaBusy ?? (isLoading ? true : undefined),
    'aria-disabled': disabledState === 'enabled' ? ariaDisabled : true,
    'aria-pressed': kind === 'toggle' ? pressed : undefined,
    className: clsx(styles.button, className),
    'data-focus-visible': isFocusVisible ? '' : undefined,
    'data-loading': isLoading ? '' : undefined,
  }

  return { ...elementProps, ...stateProps }
}
