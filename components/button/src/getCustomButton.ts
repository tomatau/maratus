import type {
  ButtonState,
  CustomElementProps,
  UseButtonResult,
} from './Button.types'
import { activateAsButton, mergeRefs } from '@maratus-lib/props'
import { getLoadingButtonProps } from './getLoadingButtonProps'
import { getSharedButtonProps } from './getSharedButtonProps'

export function getCustomButton(
  options: CustomElementProps,
  state: ButtonState,
): UseButtonResult<'custom'> {
  const { disabledState, isLoading } = state
  const isDisabled = disabledState !== 'enabled'
  const { ref, ...sharedProps } = getSharedButtonProps(options, state)
  const activationProps = isLoading
    ? getLoadingButtonProps(sharedProps)
    : activateAsButton(sharedProps, { isSuppressed: isDisabled })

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
