import type {
  ButtonState,
  CustomElementProps,
  UseButtonResult,
} from './Button.types'
import { activateAsButton, mergeRefs } from '@maratus-lib/props'
import { getSharedButtonProps } from './getSharedButtonProps'
import { getSuppressedButtonProps } from './getSuppressedButtonProps'

export function getCustomButton(
  options: CustomElementProps,
  state: ButtonState,
): UseButtonResult<'custom'> {
  const { disabledState } = state
  const { ref, ...sharedProps } = getSharedButtonProps(options, state)
  const activationProps =
    disabledState === 'enabled'
      ? activateAsButton(sharedProps, { isSuppressed: false })
      : getSuppressedButtonProps(sharedProps)

  return {
    buttonProps: {
      ...activationProps,
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      role: 'button',
      tabIndex:
        activationProps.tabIndex ?? (disabledState === 'disabled' ? -1 : 0),
    },
  }
}
