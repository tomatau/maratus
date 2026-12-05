import type {
  ButtonComponentRoot,
  ButtonState,
  UseButtonOptions,
  UseButtonResult,
} from './Button.types'
import type { MouseEvent } from 'react'
import { suppressActivation } from '@maratus-lib/props'
import { getSharedButtonProps } from './getSharedButtonProps'

export function getNativeButton(
  options:
    | UseButtonOptions<'native'>
    | UseButtonOptions<'native', ButtonComponentRoot>,
  state: ButtonState,
): UseButtonResult<'native'> {
  const { disabledState } = state
  const sharedProps = getSharedButtonProps(options, state)

  return {
    buttonProps: {
      ...suppressActivation(sharedProps, disabledState !== 'enabled'),
      ...(disabledState === 'disabled' ? { disabled: true } : {}),
      // Cancelling the click stops a focusable disabled button submitting or resetting.
      ...(disabledState === 'focusableDisabled'
        ? { onClick: cancelClick }
        : {}),
    },
  }
}

function cancelClick(event: MouseEvent) {
  event.preventDefault()
}
