import type { RadiosFieldState } from './radiosField'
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

      it(`GREQ-003 PRD-020 does not select a focusable ${state} radio on click`, () => {
        const onClick = cy.stub().as('click')
        mountRadios({ disabledBehavior: 'focusable', fieldState, onClick })

        cy.getByTestId(radio).realClick()

        cy.getByTestId(radio).should('not.be.checked')
        cy.get('@click').should('not.have.been.called')
      })

      it(`GREQ-003 does not select a focusable ${state} radio with the keyboard`, () => {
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

    it('GREQ-003 skips selecting a focusable disabled radio while arrow keys reach it', () => {
      mountRadios({ disabledBehavior: 'focusable', initialValue: SECOND_RADIO })

      cy.getByTestId(SECOND_RADIO).focus().realPress('ArrowRight')

      cy.getByTestId(DISABLED_RADIO).should('have.focus').and('not.be.checked')
      cy.getByTestId(SECOND_RADIO).should('be.checked')
    })
  })
})
