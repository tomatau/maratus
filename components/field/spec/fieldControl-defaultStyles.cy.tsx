import type { FieldRootProps } from '../src'
import type { ReactElement } from 'react'
import { cloneElement } from 'react'
import { FieldControl, FieldRoot } from '../src'
import {
  FIELD_LABEL,
  FIELD_NAME,
  HOOK_COLOUR,
  HOOK_LENGTH,
  VALUE_MISSING_ERRORS,
} from './fieldHarness'

const CONSUMER_COLOUR = 'rgb(4, 5, 6)'

type ControlFieldState = Pick<
  FieldRootProps,
  'activeErrors' | 'isLoading' | 'isReadOnly'
>

const STATE_CASES = [
  { fieldState: {}, state: 'base', suffix: '' },
  {
    fieldState: { activeErrors: VALUE_MISSING_ERRORS },
    state: 'invalid',
    suffix: '--invalid',
  },
  { fieldState: { isLoading: true }, state: 'loading', suffix: '--loading' },
  { fieldState: { isReadOnly: true }, state: 'readonly', suffix: '--readonly' },
] satisfies { fieldState: ControlFieldState; state: string; suffix: string }[]

const STYLE_CASES = [
  { group: 'bg', property: 'background-color', value: HOOK_COLOUR },
  { group: 'detail', property: 'border-top-color', value: HOOK_COLOUR },
  { group: 'fg', property: 'color', value: HOOK_COLOUR },
  {
    group: 'shadow',
    property: 'box-shadow',
    value: `${HOOK_COLOUR} 0px 1px 2px 0px`,
  },
] satisfies { group: string; property: string; value: string }[]

const BOX_CASES = [
  {
    property: 'border-top-style',
    value: 'dashed',
    variable: '--ara-field-control-border-style',
  },
  {
    property: 'border-top-width',
    value: HOOK_LENGTH,
    variable: '--ara-field-control-border-width',
  },
  {
    property: 'padding-top',
    value: HOOK_LENGTH,
    variable: '--ara-field-control-padding-block',
  },
  {
    property: 'padding-left',
    value: HOOK_LENGTH,
    variable: '--ara-field-control-padding-inline',
  },
] satisfies Cypress.StyleHook[]

describe('FieldControl default styles', () => {
  for (const { fieldState, state, suffix } of STATE_CASES) {
    for (const { group, property, value } of STYLE_CASES) {
      const variable = `--ara-field-control-${group}${suffix}` as const

      it(`PRD-029 takes its ${state} ${property} from ${variable}`, () => {
        mountControl(<input data-testid="control" />, fieldState)

        cy.getByTestId('control').assertStyleHook({ property, value, variable })
      })
    }

    it(`PRD-028 lets a consumer class rule win over the ${state} styles loaded after it`, () => {
      const style = document.createElement('style')
      style.textContent = `.custom-control { border-color: ${CONSUMER_COLOUR}; }`

      cy.document().then((doc) => doc.head.prepend(style))
      mountControl(
        <input data-testid="control" />,
        fieldState,
        'custom-control',
      )

      cy.getByTestId('control')
        .should('have.css', 'border-top-color', CONSUMER_COLOUR)
        .then(() => style.remove())
    })
  }

  for (const styleHook of BOX_CASES) {
    it(`PRD-033 takes its ${styleHook.property} from ${styleHook.variable}`, () => {
      mountControl(<input data-testid="control" />)

      cy.getByTestId('control').assertStyleHook(styleHook)
    })
  }

  it('GPRD-012 puts loading over readonly and invalid, and keeps their hooks', () => {
    mountControl(<input data-testid="control" />, {
      activeErrors: VALUE_MISSING_ERRORS,
      isLoading: true,
      isReadOnly: true,
    })

    cy.getByTestId('control').should('have.attr', 'data-loading', '')
    cy.getByTestId('control').should('have.attr', 'aria-readonly', 'true')
    cy.getByTestId('control').should('have.attr', 'aria-invalid', 'true')
    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-field-control-fg--loading',
    })
  })

  it('GPRD-012 puts readonly over invalid', () => {
    mountControl(<input data-testid="control" />, {
      activeErrors: VALUE_MISSING_ERRORS,
      isReadOnly: true,
    })

    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-field-control-fg--readonly',
    })
  })

  it('PRD-029 keeps an editable select on the base foreground', () => {
    mountControl(<select data-testid="control" />)

    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-field-control-fg',
    })
  })

  it('PRD-029 styles a natively readonly input as readonly', () => {
    mountControl(
      <input
        data-testid="control"
        readOnly
      />,
    )

    cy.getByTestId('control').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-field-control-fg--readonly',
    })
  })
})

function mountControl(
  control: ReactElement<Record<string, unknown>>,
  fieldState: ControlFieldState = {},
  className?: string,
) {
  cy.mount(
    <FieldRoot
      label={FIELD_LABEL}
      name={FIELD_NAME}
      {...fieldState}
    >
      <FieldControl className={className}>
        {({ fieldControlProps }) => cloneElement(control, fieldControlProps)}
      </FieldControl>
    </FieldRoot>,
  )
}
