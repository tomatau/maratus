import type { ChoiceControlBuilder } from './ChoiceControl.types'
import {
  activateOnSpace,
  mergeRefs,
  suppressActivation,
} from '@maratus-lib/props'
import { RADIO_NAVIGATION } from '@maratus-lib/roving-focus'
import clsx from 'clsx'
import styles from './ChoiceControl.module.css'

export const getRadioItemsControl: ChoiceControlBuilder<'radio-items'> = ({
  field,
  fieldControl,
  rovingFocus,
}) => ({
  choiceControlProps: {
    // Readonly blocks the consumer's activation, which owns the selection.
    ...suppressActivation(fieldControl.fieldControlProps, field.isReadOnly),
    ...fieldControl.validityHandlerProps,
    ref: mergeRefs(
      fieldControl.fieldControlProps.ref,
      fieldControl.validityHandlerProps.ref,
      rovingFocus.containerRef,
    ),
    'aria-labelledby': field.labelId,
    role: 'radiogroup',
  },
  getChoiceItemProps: ({ disabled = false, isSelected, ref, ...itemProps }) => {
    const isActivationBlocked = disabled || field.isReadOnly

    return {
      ...rovingFocus.getItemProps(
        activateOnSpace(itemProps, { isSuppressed: isActivationBlocked }),
        {
          isDisabled: disabled,
          isSelected,
          navigation: RADIO_NAVIGATION,
          // Selection follows focus, as in a native radio group.
          selectsOnMove: !field.isReadOnly,
        },
      ),
      className: clsx(styles.choiceControlItem, itemProps.className),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      'aria-checked': isSelected,
      ...(disabled ? { 'aria-disabled': true } : {}),
      role: 'radio',
    }
  },
})
