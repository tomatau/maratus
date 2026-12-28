import type {
  ChoiceControlBuilder,
  ChoiceControlDisabledBehavior,
  ChoiceControlMode,
  UseChoiceControlOptions,
  UseChoiceControlResult,
} from './ChoiceControl.types'
import { useFieldContext, useFieldControl } from '@maratus-component/field'
import { omitPropWithWarning } from '@maratus-lib/props'
import { useRovingFocus } from '@maratus-lib/roving-focus'
import clsx from 'clsx'
import { getListboxControl } from './getListboxControl'
import { getRadioItemsControl } from './getRadioItemsControl'
import { getRadiosControl } from './getRadiosControl'
import { getSelectControl } from './getSelectControl'
import styles from './ChoiceControl.module.css'

const UNSUPPORTED_READ_ONLY_WARNING =
  'ChoiceControl: HTML readonly does not apply to this control. Use FieldRoot isReadOnly instead.'

export function useChoiceControl<TMode extends ChoiceControlMode>(
  options: UseChoiceControlOptions<TMode>,
): UseChoiceControlResult<TMode>
// Every mode but the select takes disabledBehavior, so it reads as optional.
// ChoiceControl passes its props through, so its render prop is dropped here.
export function useChoiceControl(
  options: UseChoiceControlOptions & {
    children?: unknown
    disabledBehavior?: ChoiceControlDisabledBehavior
  },
): UseChoiceControlResult {
  const {
    children: _children,
    disabledBehavior = 'native',
    mode,
    ...fieldControlOptions
  } = omitPropWithWarning(options, 'readOnly', UNSUPPORTED_READ_ONLY_WARNING)
  const field = useFieldContext('ChoiceControl')
  const fieldControl = useFieldControl({
    ...fieldControlOptions,
    className: clsx(styles.choiceControl, fieldControlOptions.className),
  })
  const rovingFocus = useRovingFocus(disabledBehavior)
  const buildChoiceControl: ChoiceControlBuilder<ChoiceControlMode> =
    choiceControlBuilders[mode]

  return buildChoiceControl({
    disabledBehavior,
    field,
    fieldControl,
    rovingFocus,
  })
}

const choiceControlBuilders: {
  [TMode in ChoiceControlMode]: ChoiceControlBuilder<TMode>
} = {
  listbox: getListboxControl,
  'radio-items': getRadioItemsControl,
  radios: getRadiosControl,
  select: getSelectControl,
}
