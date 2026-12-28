import { getByRole } from '@testing-library/react'
import { Button } from '../src'

// The types forbid aria-pressed, so a consumer can only reach it untyped.
const authoredAriaPressed = { 'aria-pressed': 'true' }

describe('Button native mode', () => {
  describe('accessibility', () => {
    it('REQ-002 PRD-003 buttons named by text content, aria-label, and aria-labelledby have no automatic axe violations', () => {
      cy.mount(
        <main>
          <Button>Press me</Button>
          <Button aria-label="Open profile" />
          <span id="help-label">Open help</span>
          <Button aria-labelledby="help-label" />
        </main>,
      )

      cy.get('main').should(($main) => {
        for (const name of ['Press me', 'Open profile', 'Open help']) {
          expect(getByRole($main[0], 'button', { name }).tagName).to.equal(
            'BUTTON',
          )
        }
      })
      cy.injectAxeAtRoot()
      cy.auditA11y()
    })
  })

  describe('native states and semantics', () => {
    for (const { scenario, id, props } of [
      { scenario: 'omitted', id: 'REQ-031', props: {} },
      {
        scenario: 'supplied as false',
        id: 'REQ-030',
        props: { 'aria-disabled': false },
      },
      {
        scenario: 'supplied as true',
        id: 'REQ-031',
        props: { 'aria-disabled': true },
      },
    ]) {
      it(`GREQ-002 GREQ-003 ${id} button uses native disabled behaviour by default, with aria-disabled ${scenario}`, () => {
        const click = cy.stub().as('click')

        cy.mount(
          <Button
            {...props}
            disabled
          >
            Disabled
          </Button>,
        )

        cy.get('button')
          .should('have.attr', 'disabled', 'disabled')
          .and('be.disabled')
          .and('not.have.attr', 'aria-disabled')
        // Button strips its consumer handler while disabled, so listen on the DOM.
        cy.get('button')
          .then(($button) => $button[0]?.addEventListener('click', click, true))
          .realClick()
        cy.get('@click').should('not.have.been.called')
      })
    }

    it('REQ-005 REQ-008 button sets pressed accessibility state for toggle buttons', () => {
      cy.mount(
        <Button
          kind="toggle"
          pressed
        >
          Selected
        </Button>,
      )

      cy.get('button').should('have.attr', 'aria-pressed', 'true')
    })

    it('REQ-005 button keeps aria-pressed false for unpressed toggle buttons, whatever is authored', () => {
      cy.mount(
        <Button
          {...authoredAriaPressed}
          kind="toggle"
          pressed={false}
        >
          Unselected
        </Button>,
      )

      cy.get('button').should('have.attr', 'aria-pressed', 'false')
    })

    it('REQ-005 button supports mixed pressed state for toggle buttons', () => {
      cy.mount(
        <Button
          kind="toggle"
          pressed="mixed"
        >
          Mixed
        </Button>,
      )

      cy.get('button').should('have.attr', 'aria-pressed', 'mixed')
    })

    it('REQ-006 command buttons do not set aria-pressed, whatever is authored', () => {
      cy.mount(<Button {...authoredAriaPressed}>Press me</Button>)

      cy.get('button').should('not.have.attr', 'aria-pressed')
    })

    it('GREQ-002 PRD-002 GPRD-011 button can remain focusable while disabled', () => {
      cy.mount(
        <Button
          disabled
          disabledBehavior="focusable"
        >
          Disabled but focusable
        </Button>,
      )

      cy.get('button')
        .should('have.attr', 'aria-disabled', 'true')
        .and('not.have.attr', 'disabled')
    })

    it('REQ-010 native button does not set a redundant explicit button role', () => {
      cy.mount(<Button>Press me</Button>)

      cy.get('button').should('not.have.attr', 'role')
    })
  })

  describe('focus visibility', () => {
    it('PRD-004 keyboard focus exposes a focus-visible state hook', () => {
      cy.mount(<Button>Press me</Button>)

      cy.getRootElement().press(Cypress.Keyboard.Keys.TAB)

      cy.get('button')
        .should('be.focused')
        .and('have.attr', 'data-focus-visible', '')
    })

    it('PRD-004 pointer focus does not expose the focus-visible state hook', () => {
      cy.mount(<Button>Press me</Button>)

      cy.get('button').click()

      cy.get('button')
        .should('be.focused')
        .and('not.have.attr', 'data-focus-visible')
    })
  })
})
