import type { ChoiceControlBuilder } from './ChoiceControl.types'
import {
  getDisabledState,
  mergeRefs,
  omitPropWithWarning,
  preventNativeChange,
} from '@maratus-lib/props'
import clsx from 'clsx'
import styles from './ChoiceControl.module.css'

const UNSUPPORTED_READ_ONLY_WARNING =
  'ChoiceControl radio option: HTML readonly does not apply to this control. Use FieldRoot isReadOnly instead.'

export const getRadiosControl: ChoiceControlBuilder<'radios'> = ({
  disabledBehavior,
  field,
  fieldControl,
}) => ({
  choiceControlProps: {
    ...fieldControl.fieldControlProps,
    'aria-labelledby': field.labelId,
    role: 'radiogroup',
  },
  getChoiceInputProps: ({ disabled, value, ...inputProps }) => {
    const disabledState = getDisabledState({
      disabled,
      disabledBehavior,
      isLoading: field.isLoading,
    })
    const isFocusableDisabled = disabledState === 'focusableDisabled'

    return {
      ...preventNativeChange(
        {
          ...omitPropWithWarning(
            inputProps,
            'readOnly',
            UNSUPPORTED_READ_ONLY_WARNING,
          ),
          ...fieldControl.validityHandlerProps,
        },
        { disabledState, isReadOnly: field.isReadOnly },
      ),
      className: clsx(styles.choiceControlItem, inputProps.className),
      ref: mergeRefs(inputProps.ref, fieldControl.validityHandlerProps.ref),
      ...(isFocusableDisabled ? { 'aria-disabled': true } : {}),
      ...(disabledState === 'disabled' ? { disabled: true } : {}),
      // A focusable disabled radio keeps its name to stay in its group.
      name: field.name,
      // A focusable disabled radio leaves validation, as a disabled one does.
      ...(field.isRequired && !isFocusableDisabled ? { required: true } : {}),
      type: 'radio',
      value,
    }
  },
})
