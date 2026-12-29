import type { FieldRootProps } from '../src'
import { FieldRoot, Label } from '../src'
import {
  FIELD_LABEL,
  FIELD_NAME,
  HOOK_COLOUR,
  InputControl,
  VALUE_MISSING_ERRORS,
  relationshipRootProps,
} from './fieldHarness'

const LOCAL_LABEL = 'Local label'

type LabelFieldState = Pick<
  FieldRootProps,
  'activeErrors' | 'isLoading' | 'isReadOnly' | 'isRequired'
>

const STATE_HOOK_CASES = [
  {
    attribute: 'data-required',
    fieldState: { isRequired: true },
    title: 'PRD-015 PRD-016 exposes required state with data-required',
  },
  {
    attribute: 'data-readonly',
    fieldState: { isReadOnly: true },
    title: 'PRD-015 PRD-017 exposes readonly state with data-readonly',
  },
  {
    attribute: 'data-loading',
    fieldState: { isLoading: true },
    title: 'PRD-019 exposes loading state with data-loading',
  },
  {
    attribute: 'data-invalid',
    fieldState: { activeErrors: VALUE_MISSING_ERRORS },
    title: 'PRD-030 exposes invalid state with data-invalid',
  },
] satisfies { attribute: string; fieldState: LabelFieldState; title: string }[]

const STATE_STYLE_CASES = [
  {
    fieldState: { activeErrors: VALUE_MISSING_ERRORS },
    state: 'invalid',
    variable: '--ara-field-label-fg--invalid',
  },
  {
    fieldState: { isLoading: true },
    state: 'loading',
    variable: '--ara-field-label-fg--loading',
  },
  {
    fieldState: { isReadOnly: true },
    state: 'readonly',
    variable: '--ara-field-label-fg--readonly',
  },
] satisfies {
  fieldState: LabelFieldState
  state: string
  variable: Cypress.StyleHook['variable']
}[]

describe('Label', () => {
  it('REQ-002 points the label at the generated control id', () => {
    mountLabel()

    cy.getByTestId('label').assertReferences('for', ['control'])
  })

  it('PRD-003 renders the field label from context', () => {
    mountLabel()

    cy.getByTestId('label').should('have.text', FIELD_LABEL)
  })

  it('PRD-003 renders local children before the context label', () => {
    cy.mount(
      <FieldRoot
        label={FIELD_LABEL}
        name={FIELD_NAME}
      >
        <Label data-testid="label">{LOCAL_LABEL}</Label>
      </FieldRoot>,
    )

    cy.getByTestId('label').should('have.text', LOCAL_LABEL)
  })

  it('GPRD-005 applies default and consumer class names to the label', () => {
    cy.mount(
      <FieldRoot
        label={FIELD_LABEL}
        name={FIELD_NAME}
      >
        <Label
          className="custom-label"
          data-testid="label"
        />
      </FieldRoot>,
    )

    cy.getByTestId('label')
      .should('have.attr', 'class')
      .and('contain', 'label')
      .and('contain', 'custom-label')
  })

  it('GPRD-005 GPRD-006 supports common root props on Label without overriding relationship props', () => {
    cy.mount(
      <FieldRoot
        label={FIELD_LABEL}
        name={FIELD_NAME}
      >
        <Label {...createCommonRootProps(relationshipRootProps)} />
      </FieldRoot>,
    )

    cy.get('label').assertSupportsProps(relationshipRootProps)
  })

  for (const { attribute, fieldState, title } of STATE_HOOK_CASES) {
    it(title, () => {
      mountLabel(fieldState)

      cy.getByTestId('label').should('have.attr', attribute, '')
    })
  }

  it('PRD-030 leaves data-invalid off without visible errors', () => {
    mountLabel()

    cy.getByTestId('label').should('not.have.attr', 'data-invalid')
  })

  it('PRD-018 takes its foreground from its component token', () => {
    mountLabel()

    cy.getByTestId('label').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-field-label-fg',
    })
  })

  for (const { fieldState, state, variable } of STATE_STYLE_CASES) {
    it(`PRD-031 takes its ${state} foreground from ${variable}`, () => {
      mountLabel(fieldState)

      cy.getByTestId('label').assertStyleHook({
        property: 'color',
        value: HOOK_COLOUR,
        variable,
      })
    })
  }

  it('GPRD-012 puts loading over readonly and invalid, and keeps their hooks', () => {
    mountLabel({
      activeErrors: VALUE_MISSING_ERRORS,
      isLoading: true,
      isReadOnly: true,
    })

    cy.getByTestId('label').should('have.attr', 'data-loading', '')
    cy.getByTestId('label').should('have.attr', 'data-readonly', '')
    cy.getByTestId('label').should('have.attr', 'data-invalid', '')
    cy.getByTestId('label').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-field-label-fg--loading',
    })
  })

  it('GPRD-012 puts readonly over invalid', () => {
    mountLabel({ activeErrors: VALUE_MISSING_ERRORS, isReadOnly: true })

    cy.getByTestId('label').assertStyleHook({
      property: 'color',
      value: HOOK_COLOUR,
      variable: '--ara-field-label-fg--readonly',
    })
  })

  it('PRD-032 marks a required label with an asterisk in the required mark colour', () => {
    mountLabel({ isRequired: true })

    cy.getByTestId('label').should(($label) => {
      const { content } = getComputedStyle($label.get(0), '::after')

      expect(content).to.equal('" *"')
    })
    cy.getByTestId('label').assertStyleHook({
      property: 'color',
      pseudo: '::after',
      value: HOOK_COLOUR,
      variable: '--ara-field-required-mark-fg',
    })
  })
})

function mountLabel(fieldState: LabelFieldState = {}) {
  cy.mount(
    <FieldRoot
      label={FIELD_LABEL}
      name={FIELD_NAME}
      {...fieldState}
    >
      <Label data-testid="label" />
      <InputControl />
    </FieldRoot>,
  )
}
