import type { ChoiceControlBuilder } from './ChoiceControl.types'
import {
  activateOnSpace,
  getDisabledState,
  mergeRefs,
  suppressActivation,
} from '@maratus-lib/props'
import { LISTBOX_NAVIGATION } from '@maratus-lib/roving-focus'
import clsx from 'clsx'
import styles from './ChoiceControl.module.css'

export const getListboxControl: ChoiceControlBuilder<'listbox'> = ({
  disabledBehavior,
  field,
  fieldControl,
  rovingFocus,
}) => ({
  choiceControlProps: {
    // Readonly blocks the consumer's activation, which owns the selection.
    ...suppressActivation(
      fieldControl.fieldControlProps,
      field.isLoading || field.isReadOnly,
    ),
    ...fieldControl.validityHandlerProps,
    ref: mergeRefs(
      fieldControl.fieldControlProps.ref,
      fieldControl.validityHandlerProps.ref,
      rovingFocus.containerRef,
    ),
    'aria-labelledby': field.labelId,
    role: 'listbox',
  },
  getChoiceItemProps: ({ disabled, isSelected, ref, ...optionProps }) => {
    const disabledState = getDisabledState({
      disabled,
      disabledBehavior,
      isLoading: field.isLoading,
    })
    const isDisabled = disabledState !== 'enabled'
    const isActivationBlocked = isDisabled || field.isReadOnly

    return {
      ...rovingFocus.getItemProps(
        activateOnSpace(optionProps, { isSuppressed: isActivationBlocked }),
        {
          isDisabled,
          isSelected,
          navigation: LISTBOX_NAVIGATION,
          // A single-select listbox selects the option that takes focus.
          selectsOnMove: !field.isReadOnly,
        },
      ),
      className: clsx(styles.choiceControlItem, optionProps.className),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      ...(isDisabled ? { 'aria-disabled': true } : {}),
      'aria-selected': isSelected,
      role: 'option',
    }
  },
})
