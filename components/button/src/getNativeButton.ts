import type {
  NativeButtonState,
  NativeElementProps,
  UseButtonResult,
} from './Button.types'
import { getButtonTabIndex } from './getButtonTabIndex'
import { getSharedButtonProps } from './getSharedButtonProps'
import { getSuppressedButtonProps } from './getSuppressedButtonProps'

export function getNativeButton(
  options: NativeElementProps,
  state: NativeButtonState,
): UseButtonResult<'native'> {
  const { disabledState, isReactRoot } = state
  const sharedProps = getSharedButtonProps(options, state)
  if (disabledState === 'enabled') return { buttonProps: sharedProps }

  const suppressedProps = getSuppressedButtonProps(sharedProps)
  // HTML disabled already conveys the state, so it takes no ARIA copy.
  if (disabledState === 'disabled') {
    return {
      buttonProps: {
        ...suppressedProps,
        disabled: true,
        'aria-disabled': undefined,
      },
    }
  }

  // A React root may set disabled itself, or leave the tab order without a tab stop.
  return {
    buttonProps: {
      ...suppressedProps,
      ...(isReactRoot ? { disabled: false } : {}),
      tabIndex: getButtonTabIndex(suppressedProps.tabIndex, {
        disabledState,
        fallback: isReactRoot ? 0 : undefined,
      }),
    },
  }
}
