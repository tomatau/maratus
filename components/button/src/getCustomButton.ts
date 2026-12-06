import type {
  ButtonState,
  CustomButtonOptions,
  UseButtonResult,
} from './Button.types'
import type { ElementType } from 'react'
import { activateAsButton, mergeRefs, omitProps } from '@maratus-lib/props'
import { getLoadingButtonProps } from './getLoadingButtonProps'
import { getSharedButtonProps } from './getSharedButtonProps'
import { NATIVE_BUTTON_ONLY_PROPS } from './nativeButtonOnlyProps'

export function getCustomButton(
  options: CustomButtonOptions & { as?: ElementType },
  state: ButtonState,
): UseButtonResult<'custom'> {
  const { disabledState, isLoading } = state
  const isDisabled = disabledState !== 'enabled'
  const elementProps = getSharedButtonProps(options, state)
  // A React root keeps these names, since it may declare them itself.
  const { ref, ...sharedProps } =
    typeof options.as === 'string'
      ? omitProps(elementProps, NATIVE_BUTTON_ONLY_PROPS)
      : elementProps
  const activationProps = isLoading
    ? getLoadingButtonProps(sharedProps, disabledState)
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
