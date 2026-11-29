import type { ChoicesControlBuilder } from './ChoicesControl.types'
import {
  activateOnSpace,
  getDisabledState,
  mergeRefs,
  suppressActivation,
} from '@maratus-lib/props'
import clsx from 'clsx'
import { getGroupControlProps } from './getGroupControlProps'
import styles from './ChoicesControl.module.css'

export const getCheckboxItemsControl: ChoicesControlBuilder<
  'checkbox-items'
> = ({ disabledBehavior, field, fieldControl }) => ({
  choicesControlProps: {
    // Readonly blocks the consumer's activation, which owns the selection.
    ...suppressActivation(
      getGroupControlProps(field, fieldControl.fieldControlProps),
      field.isLoading || field.isReadOnly,
    ),
    ...fieldControl.validityHandlerProps,
    ref: mergeRefs(
      fieldControl.fieldControlProps.ref,
      fieldControl.validityHandlerProps.ref,
    ),
  },
  getChoicesItemProps: ({ disabled, isSelected, ref, ...itemProps }) => {
    const disabledState = getDisabledState({
      disabled,
      disabledBehavior,
      isLoading: field.isLoading,
    })
    const isDisabled = disabledState !== 'enabled'
    const isActivationBlocked = isDisabled || field.isReadOnly

    return {
      ...activateOnSpace(itemProps, { isSuppressed: isActivationBlocked }),
      className: clsx(styles.choicesControlItem, itemProps.className),
      ...(ref ? { ref: mergeRefs(ref) } : {}),
      'aria-checked': isSelected,
      ...(isDisabled ? { 'aria-disabled': true } : {}),
      ...(field.isReadOnly ? { 'aria-readonly': true } : {}),
      role: 'checkbox',
      // A natively disabled item leaves the tab order, as a disabled checkbox does.
      tabIndex: itemProps.tabIndex ?? (disabledState === 'disabled' ? -1 : 0),
    }
  },
})
