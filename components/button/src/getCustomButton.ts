import type {
  ButtonComponentRoot,
  ButtonState,
  UseButtonOptions,
  UseButtonResult,
} from './Button.types'
import { activateAsButton, mergeRefs, omitProps } from '@maratus-lib/props'
import { getSharedButtonProps } from './getSharedButtonProps'
import { NATIVE_BUTTON_ONLY_PROPS } from './nativeButtonOnlyProps'

export function getCustomButton(
  options:
    | UseButtonOptions<'custom'>
    | UseButtonOptions<'custom', ButtonComponentRoot>,
  state: ButtonState,
): UseButtonResult<'custom'> {
  const { disabledState } = state
  const isDisabled = disabledState !== 'enabled'
  const { ref, ...sharedProps } = omitProps(
    getSharedButtonProps(options, state),
    NATIVE_BUTTON_ONLY_PROPS,
  )

  return {
    buttonProps: {
      ...activateAsButton(sharedProps, { isSuppressed: isDisabled }),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      role: 'button',
      tabIndex: sharedProps.tabIndex ?? (disabledState === 'disabled' ? -1 : 0),
    },
  }
}
