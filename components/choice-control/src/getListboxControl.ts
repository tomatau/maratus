import type { ChoiceControlBuilder } from './ChoiceControl.types'
import {
  activateOnSpace,
  mergeRefs,
  suppressActivation,
} from '@maratus-lib/props'
import { LISTBOX_NAVIGATION } from '@maratus-lib/roving-focus'
import clsx from 'clsx'
import { isItemDisabled } from './isItemDisabled'
import styles from './ChoiceControl.module.css'

export const getListboxControl: ChoiceControlBuilder<'listbox'> = ({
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
    const isDisabled = isItemDisabled(field, disabled)
    const isActivationBlocked = isDisabled || field.isReadOnly
    const handlers = activateOnSpace(
      suppressActivation(optionProps, isActivationBlocked),
      isActivationBlocked,
    )
    rovingFocus.record(isSelected, isDisabled)

    return {
      ...handlers,
      onKeyDown: (event) => {
        handlers.onKeyDown?.(event)
        if (event.defaultPrevented) return
        // A single-select listbox selects the option that takes focus.
        rovingFocus.moveFocus(event, {
          navigation: LISTBOX_NAVIGATION,
          selectsOnMove: !field.isReadOnly,
        })
      },
      className: clsx(styles.choiceControlItem, optionProps.className),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      ...(isDisabled ? { 'aria-disabled': true } : {}),
      'aria-selected': isSelected,
      role: 'option',
      // The hook promotes one option to the tab stop after render.
      tabIndex: -1,
    }
  },
})
