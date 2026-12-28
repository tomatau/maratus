import {
  DISABLED_RADIO,
  ENABLED_RADIOS,
  FIELD_NAME,
  FIRST_RADIO,
  RADIOS,
  SECOND_RADIO,
  VALUE_MISSING_MESSAGE,
  getRadios,
  mountRadios,
} from './radiosField'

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

  describe('loading', () => {
    beforeEach(() => {
      mountRadios({ fieldState: { isLoading: true, isRequired: true } })
    })

    it('GPRD-008 marks the group busy but not disabled', () => {
      cy.getByTestId('control').should('have.attr', 'aria-busy', 'true')
      cy.getByTestId('control').should('not.have.attr', 'aria-disabled')
    })

    it('GPRD-008 keeps an enabled radio in its form and operable', () => {
      cy.getByTestId(FIRST_RADIO)
        .should('be.enabled')
        .and('have.prop', 'name', FIELD_NAME)
        .and('have.prop', 'required', true)

      cy.getByTestId(FIRST_RADIO).realClick()

      cy.getByTestId(FIRST_RADIO).should('be.checked')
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
