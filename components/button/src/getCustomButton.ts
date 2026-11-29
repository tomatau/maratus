import type {
  ButtonState,
  UseButtonOptions,
  UseButtonResult,
} from './Button.types'
import { activateAsButton, mergeRefs, omitProps } from '@maratus-lib/props'
import { getSharedButtonProps } from './getSharedButtonProps'

// Button passes its props through, so these can still arrive at runtime.
const NATIVE_BUTTON_ONLY_PROPS = [
  'form',
  'formAction',
  'formEncType',
  'formMethod',
  'formNoValidate',
  'formTarget',
  'type',
] as const

export function getCustomButton(
  options: UseButtonOptions<'custom'>,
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
