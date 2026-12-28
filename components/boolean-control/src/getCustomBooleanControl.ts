import type {
  CustomBooleanControlInput,
  UseCustomBooleanControlResult,
} from './BooleanControl.types'
import { activateOnSpace, omitProps } from '@maratus-lib/props'

export function getCustomBooleanControl({
  checked,
  controlProps,
  disabledState,
  field,
  role,
}: CustomBooleanControlInput): UseCustomBooleanControlResult {
  // Readonly blocks the consumer's onClick, which owns the checked state.
  const isActivationBlocked = disabledState !== 'enabled' || field.isReadOnly
  const rootProps = activateOnSpace(
    // The disabled option alone sets aria-disabled.
    omitProps(controlProps, ['aria-disabled']),
    { isSuppressed: isActivationBlocked },
  )

  return {
    booleanControlProps: {
      ...rootProps,
      'aria-checked': checked,
      ...(disabledState === 'enabled' ? {} : { 'aria-disabled': true }),
      // A custom root is not labelable, so it names itself from the label.
      'aria-labelledby': field.labelId,
      role,
      tabIndex:
        controlProps.tabIndex ?? (disabledState === 'disabled' ? -1 : 0),
    },
  }
}
