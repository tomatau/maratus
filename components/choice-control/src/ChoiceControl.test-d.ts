import type {
  ChoiceControlProps,
  RadioInputOptions,
} from './ChoiceControl.types'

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
