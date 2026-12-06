import type {
  ButtonBaseProps,
  ButtonState,
  UseButtonResult,
} from './Button.types'
import { suppressActivation } from '@maratus-lib/props'
import { cancelClick, getLoadingButtonProps } from './getLoadingButtonProps'
import { getSharedButtonProps } from './getSharedButtonProps'

export function getNativeButton(
  options: ButtonBaseProps,
  state: ButtonState,
): UseButtonResult<'native'> {
  const { disabledState, isLoading } = state
  const sharedProps = getSharedButtonProps(options, state)
  const isNativeDisabled = disabledState === 'disabled'

  return {
    buttonProps: {
      ...(isLoading
        ? getLoadingButtonProps(sharedProps, disabledState)
        : {
            ...suppressActivation(sharedProps, disabledState !== 'enabled'),
            // Cancelling the click stops a focusable disabled button submitting or resetting.
            ...(disabledState === 'focusableDisabled'
              ? { onClick: cancelClick }
              : {}),
          }),
      ...(isNativeDisabled ? { disabled: true } : {}),
      // HTML disabled already conveys the state, so loading adds no ARIA copy.
      ...(isNativeDisabled && isLoading ? { 'aria-disabled': undefined } : {}),
    },
  }
}
