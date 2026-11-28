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

const FIELD_NAME = 'radios-field'
const FIELD_LABEL = 'Radios field'
const FIELD_DESCRIPTION = 'Radios field description.'
const FIRST_RADIO = 'first-radio'
const SECOND_RADIO = 'second-radio'
const DISABLED_RADIO = 'disabled-radio'
const VALUE_MISSING_MESSAGE = 'Value missing.'

const ERROR_MAP = new Map<ValidityErrorKey, string>([
  ['valueMissing', VALUE_MISSING_MESSAGE],
])

const RADIOS = [
  { disabled: false, value: FIRST_RADIO },
  { disabled: false, value: SECOND_RADIO },
  { disabled: true, value: DISABLED_RADIO },
]

const ENABLED_RADIOS = [FIRST_RADIO, SECOND_RADIO]

type RadiosFieldState = Pick<
  FieldRootProps,
  'isLoading' | 'isReadOnly' | 'isRequired'
>

describe('ChoiceControl radios mode', () => {
  describe('semantics', () => {
    it('REQ-007 exposes the radiogroup role on the container', () => {
      mountRadios()

      cy.getByTestId('control').should('have.attr', 'role', 'radiogroup')
    })

    it('REQ-008 labels the group with the field label', () => {
      mountRadios()

      cy.getByTestId('control').assertReferences('aria-labelledby', ['label'])
    })

    it('REQ-009 REQ-010 renders radio inputs without an explicit role', () => {
      mountRadios()

      getRadios()
        .should('have.length', RADIOS.length)
        .and('have.prop', 'type', 'radio')
      getRadios().should('not.have.attr', 'role')
    })

    it('REQ-011 REQ-012 shares the field name and keeps each value', () => {
      mountRadios()

      getRadios().each(($radio, index) => {
        expect($radio.prop('name')).to.equal(FIELD_NAME)
        expect($radio.prop('value')).to.equal(RADIOS[index]?.value)
      })
    })

    it('REQ-013 checks only the selected radio', () => {
      mountRadios({ initialValue: FIRST_RADIO })

      cy.getByTestId(FIRST_RADIO).should('be.checked')
      cy.getByTestId(SECOND_RADIO).should('not.be.checked')
    })

    it('REQ-014 REQ-043 marks a required group', () => {
      mountRadios({ fieldState: { isRequired: true } })

      getRadios().should('have.prop', 'required', true)
      cy.getByTestId('control').should('have.attr', 'aria-required', 'true')
    })

    it('REQ-015 PRD-017 disables a disabled radio', () => {
      mountRadios()

      cy.getByTestId(DISABLED_RADIO).should('be.disabled')
    })

    it('REQ-025 references the description from the group', () => {
      mountRadios()

      cy.getByTestId('control').assertReferences('aria-describedby', [
        'description',
      ])
    })
  })

  describe('readonly', () => {
    beforeEach(() => {
      mountRadios({ fieldState: { isReadOnly: true } })
    })

    it('REQ-026 omits the readonly attribute on radios', () => {
      getRadios().should('not.have.attr', 'readonly')
    })

    it('REQ-027 sets aria-readonly on the group', () => {
      cy.getByTestId('control').should('have.attr', 'aria-readonly', 'true')
    })

    it('REQ-052 keeps enabled radios enabled', () => {
      for (const radio of ENABLED_RADIOS) {
        cy.getByTestId(radio).should('be.enabled')
      }
    })
  })

  describe('readonly interaction', () => {
    beforeEach(() => {
      mountRadios({
        fieldState: { isReadOnly: true },
        initialValue: FIRST_RADIO,
      })
    })

    it('REQ-054 keeps the selection when another radio is clicked', () => {
      cy.getByTestId(SECOND_RADIO).realClick()

      cy.getByTestId(FIRST_RADIO).should('be.checked')
      cy.getByTestId(SECOND_RADIO).should('not.be.checked')
    })

    it('REQ-055 keeps the selection while arrow keys move focus', () => {
      cy.getByTestId(FIRST_RADIO).focus().realPress('ArrowDown')
      cy.getByTestId(SECOND_RADIO).should('have.focus').realPress('Space')

      cy.getByTestId(FIRST_RADIO).should('be.checked')
      cy.getByTestId(SECOND_RADIO).should('not.be.checked')
    })
  })

  describe('loading', () => {
    beforeEach(() => {
      mountRadios({ fieldState: { isLoading: true } })
    })

    it('REQ-032 REQ-036 marks the group busy and disabled', () => {
      cy.getByTestId('control').should('have.attr', 'aria-busy', 'true')
      cy.getByTestId('control').should('have.attr', 'aria-disabled', 'true')
    })

    it('REQ-035 disables every radio', () => {
      getRadios().should('be.disabled')
    })
  })

  describe('errors', () => {
    beforeEach(() => {
      mountRadios({ fieldState: { isRequired: true } })
      cy.getByTestId('form').checkFormValidity()
    })

    it('PRD-014 REQ-050 REQ-051 exposes a browser-detected error on the group', () => {
      cy.getByTestId('error').should('have.text', VALUE_MISSING_MESSAGE)
      cy.getByTestId('control')
        .should('have.attr', 'aria-invalid', 'true')
        .assertReferences('aria-errormessage', ['error'])
    })

    it('PRD-014 REQ-053 clears the error once a radio is selected', () => {
      cy.getByTestId(FIRST_RADIO).check()

      cy.getByTestId('control').should('not.have.attr', 'aria-invalid')
      cy.getByTestId('control').should('not.have.attr', 'aria-errormessage')
    })
  })

  describe('interaction', () => {
    it('REQ-021 moves the selection on pointer activation', () => {
      mountRadios({ initialValue: FIRST_RADIO })

      cy.getByTestId(SECOND_RADIO).click()

      cy.getByTestId(SECOND_RADIO).should('be.checked')
      cy.getByTestId(FIRST_RADIO).should('not.be.checked')
    })

    it('REQ-022 selects an enabled radio with the keyboard', () => {
      mountRadios({ initialValue: FIRST_RADIO })

      cy.getByTestId(FIRST_RADIO).focus().realPress('ArrowRight')

      cy.getByTestId(SECOND_RADIO).should('be.checked')
      cy.getByTestId(SECOND_RADIO).realPress('ArrowLeft')
      cy.getByTestId(FIRST_RADIO).should('be.checked')
    })

    it('REQ-023 does not select a disabled radio on click', () => {
      mountRadios()

      cy.getByTestId(DISABLED_RADIO).realClick()

      cy.getByTestId(DISABLED_RADIO).should('not.be.checked')
    })

    it('REQ-024 skips the disabled radio during keyboard selection', () => {
      mountRadios({ initialValue: SECOND_RADIO })

      cy.getByTestId(SECOND_RADIO).focus().realPress('ArrowRight')

      cy.getByTestId(FIRST_RADIO).should('be.checked')
      cy.getByTestId(DISABLED_RADIO).should('not.be.checked')
    })
  })

  describe('focusable disabled', () => {
    const FOCUSABLE_CASES = [
      { fieldState: {}, radio: DISABLED_RADIO, state: 'disabled' },
      { fieldState: { isLoading: true }, radio: FIRST_RADIO, state: 'loading' },
    ] satisfies { fieldState: RadiosFieldState; radio: string; state: string }[]

    for (const { fieldState, radio, state } of FOCUSABLE_CASES) {
      const mountFocusable = (extra: RadiosFieldState = {}) =>
        mountRadios({
          disabledBehavior: 'focusable',
          fieldState: { ...fieldState, ...extra },
        })

      it(`PRD-018 REQ-060 GPRD-011 marks a focusable ${state} radio aria-disabled`, () => {
        mountFocusable()

        cy.getByTestId(radio).should('have.attr', 'aria-disabled', 'true')
      })

      it(`PRD-019 keeps a focusable ${state} radio focusable`, () => {
        mountFocusable()

        cy.getByTestId(radio).should('not.have.attr', 'disabled')
        cy.getByTestId(radio).focus().should('have.focus')
      })

      it(`REQ-061 lets Tab leave a focusable ${state} radio`, () => {
        mountFocusable()

        cy.getByTestId(radio).focus().realPress('Tab')

        cy.getByTestId(radio).should('not.have.focus')
      })

      it(`REQ-023 PRD-020 does not select a focusable ${state} radio on click`, () => {
        const onClick = cy.stub().as('click')
        mountRadios({ disabledBehavior: 'focusable', fieldState, onClick })

        cy.getByTestId(radio).realClick()

        cy.getByTestId(radio).should('not.be.checked')
        cy.get('@click').should('not.have.been.called')
      })

      it(`REQ-024 does not select a focusable ${state} radio with the keyboard`, () => {
        mountFocusable()

        cy.getByTestId(radio).focus().realPress('Space')

        cy.getByTestId(radio).should('not.be.checked')
      })

      it(`PRD-021 leaves required off a focusable ${state} radio`, () => {
        mountFocusable({ isRequired: true })

        cy.getByTestId(radio).should('not.have.attr', 'required')
      })

      it(`PRD-022 keeps the name on a focusable ${state} radio`, () => {
        mountFocusable()

        cy.getByTestId(radio).should('have.attr', 'name', FIELD_NAME)
      })
    }

    it('REQ-024 skips selecting a focusable disabled radio while arrow keys reach it', () => {
      mountRadios({ disabledBehavior: 'focusable', initialValue: SECOND_RADIO })

      cy.getByTestId(SECOND_RADIO).focus().realPress('ArrowRight')

      cy.getByTestId(DISABLED_RADIO).should('have.focus').and('not.be.checked')
      cy.getByTestId(SECOND_RADIO).should('be.checked')
    })
  })

  describe('accessibility', () => {
    it('REQ-007 REQ-008 REQ-009 REQ-010 REQ-027 REQ-043 PRD-002 has no violations', () => {
      mountRadios({
        fieldState: { isReadOnly: true, isRequired: true },
        initialValue: FIRST_RADIO,
      })

      cy.injectAxeAtRoot()
      cy.auditA11y()
    })
  })
})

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

function mountRadios(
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

function getRadios() {
  return cy.getByTestId('control').find('input')
}
