import type { ChoicesControlBuilder } from './ChoicesControl.types'
import {
  activateOnSpace,
  getDisabledState,
  mergeRefs,
  suppressActivation,
} from '@maratus-lib/props'
import { LISTBOX_NAVIGATION } from '@maratus-lib/roving-focus'
import clsx from 'clsx'
import styles from './ChoicesControl.module.css'

export const getMultiListboxControl: ChoicesControlBuilder<'listbox'> = ({
  disabledBehavior,
  field,
  fieldControl,
  rovingFocus,
}) => ({
  choicesControlProps: {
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
    'aria-multiselectable': true,
    role: 'listbox',
  },
  getChoicesItemProps: ({ disabled, isSelected, ref, ...optionProps }) => {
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
          // A multi-select listbox toggles on Space, not on focus.
          selectsOnMove: false,
        },
      ),
      className: clsx(styles.choicesControlItem, optionProps.className),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      ...(isDisabled ? { 'aria-disabled': true } : {}),
      'aria-selected': isSelected,
      role: 'option',
    }
  },
})
