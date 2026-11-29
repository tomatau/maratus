import { Button } from '../src'

describe('Button native mode', () => {
  describe('accessibility', () => {
    it('REQ-001 REQ-002 PRD-003 button renders native button semantics and has no automatic axe violations', () => {
      cy.mount(<Button>Press me</Button>)

      cy.get('button').should('have.text', 'Press me')

      cy.injectAxeAtRoot()
      cy.auditA11y()
    })
  })

  describe('native states and semantics', () => {
    it('REQ-013 button forwards an explicit type value', () => {
      cy.mount(<Button type="button">Press me</Button>)

      cy.get('button').should('have.attr', 'type', 'button')
    })

    it('GPRD-008 REQ-004 REQ-008 PRD-001 button sets loading accessibility state', () => {
      cy.mount(<Button isLoading>Saving</Button>)

      cy.get('button')
        .should('have.attr', 'aria-busy', 'true')
        .and('have.attr', 'aria-disabled', 'true')
        .and('be.disabled')
    })

    it("PRD-005 keeps the consumer's aria-busy over the loading state", () => {
      cy.mount(
        <Button
          aria-busy="false"
          isLoading
        >
          Saving
        </Button>,
      )

      cy.get('button').should('have.attr', 'aria-busy', 'false')
    })

    it('REQ-003 button uses native disabled behaviour by default', () => {
      cy.mount(<Button disabled>Disabled</Button>)

      cy.get('button')
        .should('have.attr', 'disabled', 'disabled')
        .and('have.attr', 'aria-disabled', 'true')
        .and('be.disabled')
    })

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

    it('REQ-006 command buttons do not set aria-pressed', () => {
      cy.mount(<Button>Press me</Button>)

      cy.get('button').should('not.have.attr', 'aria-pressed')
    })

    it('REQ-003 REQ-004 PRD-002 GPRD-011 button can remain focusable while disabled', () => {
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
    it('REQ-021 PRD-004 keyboard focus exposes a focus-visible state hook', () => {
      cy.mount(<Button>Press me</Button>)

      cy.getRootElement().press(Cypress.Keyboard.Keys.TAB)

      cy.get('button')
        .should('be.focused')
        .and('have.attr', 'data-focus-visible', '')
    })

    it('REQ-022 pointer focus does not expose the focus-visible state hook', () => {
      cy.mount(<Button>Press me</Button>)

      cy.get('button').click()

      cy.get('button')
        .should('be.focused')
        .and('not.have.attr', 'data-focus-visible')
    })

    it('REQ-021 native button remains compatible with the browser focus-visible pseudo-class', () => {
      cy.mount(<Button>Press me</Button>)

      cy.getRootElement().press(Cypress.Keyboard.Keys.TAB)

      cy.get('button')
        .should('be.focused')
        .and(($button) => {
          expect($button[0].matches(':focus-visible')).to.equal(true)
        })
    })
  })
})
