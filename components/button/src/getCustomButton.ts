import type {
  ButtonState,
  CustomButtonOptions,
  UseButtonResult,
} from './Button.types'
import type { ElementType } from 'react'
import { activateAsButton, mergeRefs, omitProps } from '@maratus-lib/props'
import { getSharedButtonProps } from './getSharedButtonProps'
import { NATIVE_BUTTON_ONLY_PROPS } from './nativeButtonOnlyProps'

export function getCustomButton(
  options: CustomButtonOptions & { as?: ElementType },
  state: ButtonState,
): UseButtonResult<'custom'> {
  const { disabledState } = state
  const isDisabled = disabledState !== 'enabled'
  const elementProps = getSharedButtonProps(options, state)
  // A React root keeps these names, since it may declare them itself.
  const { ref, ...sharedProps } =
    typeof options.as === 'string'
      ? omitProps(elementProps, NATIVE_BUTTON_ONLY_PROPS)
      : elementProps

  return {
    buttonProps: {
      ...activateAsButton(sharedProps, { isSuppressed: isDisabled }),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      role: 'button',
      tabIndex: sharedProps.tabIndex ?? (disabledState === 'disabled' ? -1 : 0),
    },
  }
}
