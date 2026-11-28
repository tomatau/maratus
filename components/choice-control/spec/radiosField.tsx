import type { ChoiceControlDisabledBehavior } from '../src'
import type { FieldRootProps, ValidityErrorKey } from '@maratus-component/field'
import {
  Description,
  ErrorMessage,
  FieldRoot,
  Label,
} from '@maratus-component/field'
import { useState } from 'react'
import { ChoiceControl } from '../src'

export const FIELD_NAME = 'radios-field'
export const FIELD_LABEL = 'Radios field'
export const FIELD_DESCRIPTION = 'Radios field description.'
export const FIRST_RADIO = 'first-radio'
export const SECOND_RADIO = 'second-radio'
export const DISABLED_RADIO = 'disabled-radio'
export const VALUE_MISSING_MESSAGE = 'Value missing.'

const ERROR_MAP = new Map<ValidityErrorKey, string>([
  ['valueMissing', VALUE_MISSING_MESSAGE],
])

export const RADIOS = [
  { disabled: false, value: FIRST_RADIO },
  { disabled: false, value: SECOND_RADIO },
  { disabled: true, value: DISABLED_RADIO },
]

export const ENABLED_RADIOS = [FIRST_RADIO, SECOND_RADIO]

export type RadiosFieldState = Pick<
  FieldRootProps,
  'isLoading' | 'isReadOnly' | 'isRequired'
>

function RadiosField(props: {
  disabledBehavior?: ChoiceControlDisabledBehavior
  fieldState: RadiosFieldState
  initialValue: string | null
  onClick?: () => void
}) {
  const [value, setValue] = useState(props.initialValue)

  return (
    <form data-testid="form">
      <FieldRoot
        description={FIELD_DESCRIPTION}
        errorMap={ERROR_MAP}
        label={FIELD_LABEL}
        name={FIELD_NAME}
        {...props.fieldState}
      >
        <Label data-testid="label" />
        <ChoiceControl
          disabledBehavior={props.disabledBehavior}
          mode="radios"
          onChange={(event) => setValue(event.currentTarget.value)}
        >
          {({ choiceControlProps, getChoiceInputProps }) => (
            <div
              data-testid="control"
              {...choiceControlProps}
            >
              {RADIOS.map((radio) => (
                <label key={radio.value}>
                  <input
                    data-testid={radio.value}
                    {...getChoiceInputProps({
                      checked: value === radio.value,
                      disabled: radio.disabled,
                      onClick: props.onClick,
                      value: radio.value,
                    })}
                  />
                  {radio.value}
                </label>
              ))}
            </div>
          )}
        </ChoiceControl>
        <Description data-testid="description" />
        <ErrorMessage data-testid="error" />
      </FieldRoot>
    </form>
  )
}

export function mountRadios(
  options: {
    disabledBehavior?: ChoiceControlDisabledBehavior
    fieldState?: RadiosFieldState
    initialValue?: string
    onClick?: () => void
  } = {},
) {
  cy.mount(
    <RadiosField
      disabledBehavior={options.disabledBehavior}
      fieldState={options.fieldState ?? {}}
      initialValue={options.initialValue ?? null}
      onClick={options.onClick}
    />,
  )
}

export function getRadios() {
  return cy.getByTestId('control').find('input')
}
