import type {
  ChoiceControlProps,
  RadioInputOptions,
  UseChoiceControlOptions,
} from './ChoiceControl.types'
import { ChoiceControl } from './ChoiceControl'

export const READONLY_RADIO_OPTIONS: RadioInputOptions = {
  // @ts-expect-error PRD-005 native radios do not accept readOnly
  readOnly: true,
  value: 'radio',
}

export const SELECT_WITH_DISABLED_BEHAVIOR: ChoiceControlProps<'select'> = {
  children: () => null,
  // @ts-expect-error PRD-023 the select takes no disabledBehavior
  disabledBehavior: 'focusable',
  mode: 'select',
}

// PRD-023 PRD-039 the options for any mode keep the select's limits.
export function SelectInAnyMode() {
  // @ts-expect-error The select mode takes no aria-disabled.
  const _ariaDisabled: UseChoiceControlOptions = {
    'aria-disabled': true,
    mode: 'select',
  }
  const _disabledBehavior: UseChoiceControlOptions = {
    // @ts-expect-error The select mode takes no disabledBehavior.
    disabledBehavior: 'focusable',
    mode: 'select',
  }
}

// PRD-039 the consumer sets disabled on the select.
export function AriaDisabledSelect() {
  return (
    // @ts-expect-error The select mode takes no aria-disabled.
    <ChoiceControl
      aria-disabled
      mode="select"
    >
      {() => null}
    </ChoiceControl>
  )
}
