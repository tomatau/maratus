import {
  DISABLED_RADIO,
  FIELD_NAME,
  FIRST_RADIO,
  SECOND_RADIO,
  mountRadios,
} from './radiosField'

describe('ChoiceControl radios interaction', () => {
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

    it('GREQ-003 does not select a disabled radio on click', () => {
      mountRadios()

      cy.getByTestId(DISABLED_RADIO).realClick()

      cy.getByTestId(DISABLED_RADIO).should('not.be.checked')
    })

    it('GREQ-003 skips the disabled radio during keyboard selection', () => {
      mountRadios({ initialValue: SECOND_RADIO })

      cy.getByTestId(SECOND_RADIO).focus().realPress('ArrowRight')

      cy.getByTestId(FIRST_RADIO).should('be.checked')
      cy.getByTestId(DISABLED_RADIO).should('not.be.checked')
    })
  })

  describe('focusable disabled', () => {
    it('PRD-018 REQ-060 GPRD-011 marks a focusable disabled radio aria-disabled', () => {
      mountRadios({ disabledBehavior: 'focusable' })

      cy.getByTestId(DISABLED_RADIO).should(
        'have.attr',
        'aria-disabled',
        'true',
      )
    })

    it('PRD-019 keeps a focusable disabled radio focusable', () => {
      mountRadios({ disabledBehavior: 'focusable' })

      cy.getByTestId(DISABLED_RADIO).should('not.have.attr', 'disabled')
      cy.getByTestId(DISABLED_RADIO).focus().should('have.focus')
    })

    it('REQ-061 lets Tab leave a focusable disabled radio', () => {
      mountRadios({ disabledBehavior: 'focusable' })

      cy.getByTestId(DISABLED_RADIO).focus().realPress('Tab')

      cy.getByTestId(DISABLED_RADIO).should('not.have.focus')
    })

    it('GREQ-003 PRD-020 does not select a focusable disabled radio on click', () => {
      const onClick = cy.stub().as('click')
      mountRadios({ disabledBehavior: 'focusable', onClick })

      cy.getByTestId(DISABLED_RADIO).realClick()

      cy.getByTestId(DISABLED_RADIO).should('not.be.checked')
      cy.get('@click').should('not.have.been.called')
    })

    it('GREQ-003 does not select a focusable disabled radio with the keyboard', () => {
      mountRadios({ disabledBehavior: 'focusable' })

      cy.getByTestId(DISABLED_RADIO).focus().realPress('Space')

      cy.getByTestId(DISABLED_RADIO).should('not.be.checked')
    })

    it('PRD-021 leaves required off a focusable disabled radio', () => {
      mountRadios({
        disabledBehavior: 'focusable',
        fieldState: { isRequired: true },
      })

      cy.getByTestId(DISABLED_RADIO).should('not.have.attr', 'required')
    })

    it('PRD-022 keeps the name on a focusable disabled radio', () => {
      mountRadios({ disabledBehavior: 'focusable' })

      cy.getByTestId(DISABLED_RADIO).should('have.attr', 'name', FIELD_NAME)
    })

    it('GREQ-003 skips selecting a focusable disabled radio while arrow keys reach it', () => {
      mountRadios({ disabledBehavior: 'focusable', initialValue: SECOND_RADIO })

      cy.getByTestId(SECOND_RADIO).focus().realPress('ArrowRight')

      cy.getByTestId(DISABLED_RADIO).should('have.focus').and('not.be.checked')
      cy.getByTestId(SECOND_RADIO).should('be.checked')
    })
  })
})
