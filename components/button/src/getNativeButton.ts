import type {
  NativeButtonState,
  NativeElementProps,
  UseButtonResult,
} from './Button.types'
import { suppressActivation } from '@maratus-lib/props'
import { cancelClick, getLoadingButtonProps } from './getLoadingButtonProps'
import { getSharedButtonProps } from './getSharedButtonProps'

export function getNativeButton(
  options: NativeElementProps,
  state: NativeButtonState,
): UseButtonResult<'native'> {
  const { disabledState, isLoading, isReactRoot } = state
  const sharedProps = getSharedButtonProps(options, state)
  const isNativeDisabled = disabledState === 'disabled'

  return {
    buttonProps: {
      ...(isLoading
        ? getLoadingButtonProps(sharedProps)
        : {
            ...suppressActivation(sharedProps, disabledState !== 'enabled'),
            // Cancelling the click stops a focusable disabled button submitting or resetting.
            ...(disabledState === 'focusableDisabled'
              ? { onClick: cancelClick }
              : {}),
          }),
      // A React root may leave the tab order unless given a tab stop, or set disabled itself.
      ...(isReactRoot && disabledState === 'focusableDisabled'
        ? { disabled: false, tabIndex: sharedProps.tabIndex ?? 0 }
        : {}),
      // HTML disabled already conveys the state, so it takes no ARIA copy.
      ...(isNativeDisabled
        ? { disabled: true, 'aria-disabled': undefined }
        : {}),
    },
  }
}
